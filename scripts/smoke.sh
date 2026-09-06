#!/usr/bin/env bash
#
# Live smoke check — the gate the xUnit suite structurally cannot be.
#
# Every rule this script asserts is already covered by a passing backend spec. That is the point.
# A spec drives the validator with a read model the spec itself placed there, and it runs with no
# authenticated subject on the command context, so it exercises neither the projection that supplies
# that read model in production nor the command-side resolution path that hands it over. Both of
# those were wrong at once while all 986 specs stayed green, and the household could complete one
# paid chore as many times as it liked. See Planning/backlog/DUPLICATE-COMPLETION-LIVE.md.
#
# So this runs against a *running stack* with a *signed-in member*, and it asserts the outcomes a
# person would see. It is the only gate here that can fail for the right reason.
#
# Usage:
#   ./scripts/dev.sh up
#   ./scripts/dev.sh run                     # in another shell; wait for the seed to finish
#   scripts/smoke.sh
#
# Environment:
#   BASE_URL      default http://localhost:5000
#   CHRONICLE     docker container running Chronicle, default homeapp-chronicle-1
#   STORE_DB      the read-model database; discovered by looking for a `members` collection
#   EMILY_ID / PAPPA_ID   skip the Mongo lookup and use these instead
#
# Requires the Development seed (three members, PIN 1234). Re-running on the same day is safe: the
# completion checks adapt to a board where today's work is already done. The one that cannot adapt
# is the everybody's-own control at the end — it needs work the second member has not done today —
# and it says so and skips rather than passing.
#
# bash 3.2 compatible on purpose — macOS ships 3.2, so no mapfile and no readarray.

set -u

# Ports and the Chronicle container name come from scripts/dev-settings.sh, which reads `.env`.
# The old defaults here were `http://localhost:5000` and `homeapp-chronicle-1` - the second a name
# left behind by the rename to Varde that could never match anything, and the first a port that
# belongs to a different project on at least one machine.
# shellcheck disable=SC1091
. "$(cd "$(dirname "$0")" && pwd)/dev-settings.sh"

BASE_URL="${BASE_URL:-$VARDE_BASE_URL}"
CHRONICLE="${CHRONICLE:-$VARDE_CHRONICLE_CONTAINER}"
COOKIES="$(mktemp -t varde-smoke)"
trap 'rm -f "$COOKIES"' EXIT

PASSED=0
FAILED=0

pass() {
    PASSED=$((PASSED + 1))
    printf '  \033[32mPASS\033[0m  %s\n' "$1"
}
fail() {
    FAILED=$((FAILED + 1))
    printf '  \033[31mFAIL\033[0m  %s\n' "$1"
    [ $# -gt 1 ] && printf '        %s\n' "$2"
}
info() { printf '        %s\n' "$1"; }
head1() { printf '\n\033[1m%s\033[0m\n' "$1"; }

need() {
    command -v "$1" >/dev/null 2>&1 || {
        echo "smoke.sh needs '$1' on PATH." >&2
        exit 2
    }
}
need curl
need jq

# ---------------------------------------------------------------------------- the stack is up

head1 "The stack answers"

live=$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/health/live" 2>/dev/null || echo 000)
ready=$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/health/ready" 2>/dev/null || echo 000)

if [ "$live" = "204" ]; then pass "/health/live is 204"; else
    fail "/health/live is 204" "got $live — is the app running on $BASE_URL?"
    echo
    echo "Nothing below can run without the app. Start it and try again." >&2
    exit 1
fi
# ready covers Chronicle and Mongo, so it is the one that fails when only the app is up.
if [ "$ready" = "204" ]; then pass "/health/ready is 204 (Chronicle and Mongo reachable)"; else
    fail "/health/ready is 204" "got $ready — ./scripts/dev.sh up?"
    exit 1
fi

# ---------------------------------------------------------------------------- who to sign in as
#
# The member ids change with every reseed, and the only anonymous way to list members is
# Household/Members/Listing.AllMembers, which is an *observable* query — over plain HTTP it answers
# isReady:false with null data, because it is meant to be subscribed to over the websocket the
# frontend opens. Rather than speak that protocol in bash, read the ids from Mongo. Override with
# EMILY_ID / PAPPA_ID to point this at a stack that is not the dev seed.

# Which database holds the read models is the event store name, which the rename to Varde changes and
# a future namespace split would change again. Discovered by looking for the one with a `members`
# collection rather than hardcoded, so this script does not quietly start reporting "has the seed run?"
# the day that name moves. Override with STORE_DB.
find_store_db() {
    docker exec "$CHRONICLE" mongosh --quiet --eval \
        'db.adminCommand({listDatabases:1}).databases
            .map(d => d.name)
            .filter(n => !["admin","config","local"].includes(n) && n.indexOf("+") < 0)
            .filter(n => db.getSiblingDB(n).getCollectionNames().indexOf("members") >= 0)
            .forEach(n => print(n));' \
        2>/dev/null | tr -d '\r' | head -1
}

STORE_DB="${STORE_DB:-$(find_store_db)}"

member_id() {
    # Concatenated onto a string on purpose: printing the _id alone renders it as UUID('…'), because
    # the read model's key is stored as a BSON binary UUID rather than as text. The grep is a second
    # line of defence — a lookup that returned anything but a bare guid would otherwise be posted as
    # the member id and come back as an unreadable JSON binding error rather than "no such member".
    docker exec "$CHRONICLE" mongosh "$STORE_DB" --quiet --eval \
        "db.members.find({},{name:1}).forEach(m => { if (String(m.name) === \"$1\") print('' + m._id); });" \
        2>/dev/null |
        tr -d '\r' |
        grep -oE '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}' |
        head -1
}

EMILY_ID="${EMILY_ID:-$(member_id Emily)}"
PAPPA_ID="${PAPPA_ID:-$(member_id Pappa)}"

# Why nothing came back, when nothing came back. Four different problems all surface as an empty
# lookup, and only one of them is the one a reader guesses — an empty answer reads as "the seed has
# not run" whatever caused it, and sends the next person looking at the seeder. The likeliest cause
# by a distance is that CHRONICLE names a container that is not there: the default matches what
# `docker compose up` produces from a directory still called HomeApp, so a checkout under any other
# name has a different one. Answers empty when the container and the database are both fine, which
# is the only case where "has the seed run?" is the right question.
chronicle_trouble() {
    if ! command -v docker >/dev/null 2>&1; then
        echo "docker is not on PATH, so nothing here can be read out of Chronicle at all"
        return
    fi
    if ! docker ps --format '{{.Names}}' >/dev/null 2>&1; then
        echo "the docker daemon is not answering — 'docker ps' failed; is Docker started?"
        return
    fi
    if ! docker ps --format '{{.Names}}' 2>/dev/null | grep -qx "$CHRONICLE"; then
        running=$(docker ps --format '{{.Names}}' 2>/dev/null | tr '\n' ' ' | sed 's/ *$//')
        if [ -z "$running" ]; then
            echo "no container named '$CHRONICLE' is running, and neither is anything else — ./scripts/dev.sh up"
        else
            echo "no container named '$CHRONICLE' (CHRONICLE) — running: $running"
        fi
        return
    fi
    if [ -z "${STORE_DB:-}" ]; then
        echo "container '$CHRONICLE' is running, but no database in it has a 'members' collection — has the seed run?"
        return
    fi
    echo ""
}

if [ -z "$EMILY_ID" ] || [ -z "$PAPPA_ID" ]; then
    trouble="$(chronicle_trouble)"
    if [ -z "$trouble" ]; then
        trouble="no Emily/Pappa in database '$STORE_DB' via '$CHRONICLE' — has the seed run?"
    fi
    fail "found the seeded members" "$trouble"
    echo
    echo "Set EMILY_ID and PAPPA_ID by hand to run against a non-seeded stack." >&2
    exit 1
fi

# ---------------------------------------------------------------------------- helpers

sign_in() { # member-id pin
    rm -f "$COOKIES"
    curl -s -c "$COOKIES" -X POST "$BASE_URL/api/identity/sign-in" \
        -H 'Content-Type: application/json' -H 'Accept-Language: en' \
        -d "{\"memberId\":\"$1\",\"pin\":\"$2\"}"
}

get() { # path [accept-language]
    curl -s -b "$COOKIES" "$BASE_URL$1" -H "Accept-Language: ${2:-en}"
}

post() { # path body [accept-language]
    curl -s -b "$COOKIES" -X POST "$BASE_URL$1" \
        -H 'Content-Type: application/json' -H "Accept-Language: ${3:-en}" -d "$2"
}

# The command envelope reports refusal in three different fields, and only reading all of them tells
# a rejected command apart from an unauthorized one — an unauthorized call carries no validation
# errors, which is exactly what a passing-looking assertion mistakes for a working rule.
verdict() { jq -r '"isSuccess=\(.isSuccess) isAuthorized=\(.isAuthorized) isValid=\(.isValid) hasExceptions=\(.hasExceptions) messages=\([.validationResults[]?.message]|join("|"))"'; }
accepted() { jq -e '.isSuccess == true and .hasExceptions == false' >/dev/null 2>&1; }
refused_by_validation() { jq -e '.isSuccess == false and .isAuthorized == true and .isValid == false and .hasExceptions == false and ([.validationResults[]?]|length) > 0' >/dev/null 2>&1; }

owed_for() { # member-id — via the API, not Mongo, so it is the number a parent is shown
    get "/api/progression/profile/for-member?memberId=$1" | jq -r '.data.owed // empty'
}

# ---------------------------------------------------------------------------- sign in

head1 "A child signs in and sees her board"

me=$(sign_in "$EMILY_ID" 1234)
if echo "$me" | jq -e '.memberId' >/dev/null 2>&1; then
    pass "Emily signs in ($(echo "$me" | jq -r '.name'), role $(echo "$me" | jq -r '.role'))"
else
    fail "Emily signs in" "$(echo "$me" | head -c 200)"
    exit 1
fi

board=$(get "/api/chores/board/for-member?memberId=$EMILY_ID")
if echo "$board" | jq -e '.isSuccess == true and (.data|length) > 0' >/dev/null 2>&1; then
    pass "her board loads with $(echo "$board" | jq -r '.data|length') chores on it"
else
    # This is where a stale event store surfaces: a store written by a build whose event shape has
    # since changed fails server-side inside Chronicle, and the message arrives here as an exception
    # rather than as anything domain-shaped.
    fail "her board loads" "$(echo "$board" | jq -c '{isSuccess,hasExceptions,exceptionMessages}')"
    info "A 'cannot be converted' exception here means stored events predate an event-type change."
    info "For disposable development data only: ./scripts/dev.sh reset"
    info "Never reset household data; it needs an explicit event revision or migration."
    info "A clean empty result after a read-model change needs a projection replay, not a reset."
    exit 1
fi

# ---------------------------------------------------------------------------- the rule that pays

head1 "The same chore cannot be completed twice in one day"

# Prefer an Oppdrag, because on a Plikt a repeat costs only experience while on an Oppdrag it is
# money, and money is the reason this check exists.
open_paid=$(echo "$board" | jq -r 'first(.data[] | select(.isDone == false and .reward > 0)) | .choreId // empty')
open_any=$(echo "$board" | jq -r 'first(.data[] | select(.isDone == false)) | .choreId // empty')
done_any=$(echo "$board" | jq -r 'first(.data[] | select(.isDone == true)) | .choreId // empty')

target="$open_paid"
[ -z "$target" ] && target="$open_any"

if [ -n "$target" ]; then
    title=$(echo "$board" | jq -r --arg c "$target" 'first(.data[] | select(.choreId == $c)) | .title')
    reward=$(echo "$board" | jq -r --arg c "$target" 'first(.data[] | select(.choreId == $c)) | .reward')
    experience=$(echo "$board" | jq -r --arg c "$target" 'first(.data[] | select(.choreId == $c)) | .experience')
    info "using \"$title\" — $reward kr, $experience xp"

    before_owed=$(owed_for "$EMILY_ID")
    body="{\"memberId\":\"$EMILY_ID\",\"choreId\":\"$target\"}"

    first=$(post /api/chores/complete "$body")
    if echo "$first" | accepted; then
        pass "the first completion is accepted"
    else
        fail "the first completion is accepted" "$(echo "$first" | verdict)"
    fi

    # No sleep between the two. Waiting would let the projection catch up and would quietly turn this
    # into a much weaker check — the defect this guards against is precisely that the validator reads
    # a collection that never arrives, and back-to-back is how a child double-taps a tile.
    second=$(post /api/chores/complete "$body")
    if echo "$second" | refused_by_validation; then
        pass "the immediate repeat is refused: \"$(echo "$second" | jq -r '.validationResults[0].message')\""
    else
        fail "the immediate repeat is refused" "$(echo "$second" | verdict)"
        info "This is the money-affecting defect. On an Oppdrag every repeat is another debt."
    fi

    third=$(post /api/chores/complete "$body" nb-NO)
    if echo "$third" | refused_by_validation; then
        message=$(echo "$third" | jq -r '.validationResults[0].message')
        pass "a repeat after the projection has settled is refused too"
        # The refusal message must arrive in the caller's language. The accessor is read lazily per
        # request for this reason; a captured string freezes whichever language built the validator.
        if [ "$message" != "$(echo "$second" | jq -r '.validationResults[0].message')" ]; then
            pass "and it is localized: \"$message\""
        else
            fail "the refusal is localized" "nb-NO returned the English text: \"$message\""
        fi
    else
        fail "a repeat after the projection has settled is refused too" "$(echo "$third" | verdict)"
    fi

    if [ -n "$reward" ] && [ "$reward" -gt 0 ] && [ -n "$before_owed" ]; then
        after_owed=$(owed_for "$EMILY_ID")
        expected=$((before_owed + reward))
        if [ "$after_owed" = "$expected" ]; then
            pass "she is owed $reward kr more, once and only once ($before_owed → $after_owed)"
        else
            fail "she is owed $reward kr more, once and only once" \
                "was $before_owed, expected $expected, got $after_owed"
        fi
    fi
elif [ -n "$done_any" ]; then
    # Everything on today's board is done, so the accept half cannot run. The refusal half still can,
    # and it is the half that guards the money.
    info "today's board is fully done — checking the refusal only"
    again=$(post /api/chores/complete "{\"memberId\":\"$EMILY_ID\",\"choreId\":\"$done_any\"}")
    if echo "$again" | refused_by_validation; then
        pass "completing an already-done chore is refused: \"$(echo "$again" | jq -r '.validationResults[0].message')\""
    else
        fail "completing an already-done chore is refused" "$(echo "$again" | verdict)"
    fi
    info "For a disposable dev seed, rerun the full check after: ./scripts/dev.sh reset"
else
    fail "there is a chore to complete" "the board came back with nothing due and nothing done"
fi

# ---------------------------------------------------------------------------- one job, one payment
#
# ⚠️ SEEN GREEN, NEVER SEEN RED. Every other check in this file was watched failing before it was
# trusted. These have since run green against a live stack — 19 of 19, recorded in
# Planning/SESSION_HANDOVER.md — but the defect they guard has not been planted since, so a pass here
# is still an unconfirmed one. Plant it by making CompleteValidator's shared-work rule read
# `completionLog` instead of ChoreCompletionLog, and the Pappa refusal below is what should turn.
#
# What they are for: the defect they guard is invisible to the whole xUnit suite in the way that
# matters, because the suite has one member per scenario and the harness materializes read models per
# event source. This is the only place two real members meet one real projection.
#
# Selected by title, which is a dependency on the Development seed and is deliberate. The board does
# not publish IsSharedWork — a card tells a child what the job gives, not that somebody else may take
# it first — so there is nothing in the payload to select on. «Tømme oppvaskmaskinen» is an Oppdrag
# open to anyone, expected every day, and marked as one job because there is one dishwasher.

head1 "A job the household needs done once is paid once, not once per member"

shared_title="Tømme oppvaskmaskinen"

sign_in "$EMILY_ID" 1234 >/dev/null
board=$(get "/api/chores/board/for-member?memberId=$EMILY_ID")
# `// empty` is wrong for a boolean — jq's alternative operator treats false the same as null, so a
# card that is present and not done comes back indistinguishable from one that is not on the board at
# all. Every isDone read here goes through the three-way form instead, which also makes a failure
# message say which of the two it actually was.
card_state() { # chore-id — absent | done | not-done
    jq -r --arg c "$1" \
        '[.data[] | select(.choreId == $c)]
            | if length == 0 then "absent" elif .[0].isDone then "done" else "not-done" end'
}

shared=$(echo "$board" | jq -r --arg t "$shared_title" 'first(.data[] | select(.title == $t)) | .choreId // empty')
shared_reward=$(echo "$board" | jq -r --arg t "$shared_title" 'first(.data[] | select(.title == $t)) | .reward // 0')
shared_state=$(echo "$board" | card_state "$shared")

if [ -z "$shared" ]; then
    fail "the shared chore is on Emily's board" \
        "no \"$shared_title\" in her board — reseed, or the seed no longer marks it as one job"
else
    info "using \"$shared_title\" — $shared_reward kr, one dishwasher"
    body="{\"memberId\":\"$EMILY_ID\",\"choreId\":\"$shared\"}"

    if [ "$shared_state" = "done" ]; then
        info "Emily has already done it today, so the accept half is skipped"
        pass "Emily has the completed job to her name"
    else
        hers=$(post /api/chores/complete "$body")
        if echo "$hers" | accepted; then
            pass "Emily empties the dishwasher and is paid for it"
        else
            fail "Emily empties the dishwasher and is paid for it" "$(echo "$hers" | verdict)"
        fi
    fi

    # Her own repeat, so the two refusals can be compared. They mean different things — "you have
    # done this" and "the house no longer needs this" — and if they ever read the same, nobody can
    # tell from the outside which rule fired.
    own_repeat=$(post /api/chores/complete "$body")
    own_message=$(echo "$own_repeat" | jq -r '.validationResults[0].message // empty')
    if echo "$own_repeat" | refused_by_validation; then
        pass "her own repeat is refused: \"$own_message\""
    else
        fail "her own repeat is refused" "$(echo "$own_repeat" | verdict)"
    fi

    # Done cards sink rather than vanish, and hers is the evidence of her morning. The rule that
    # takes the card off everybody else's board must not take it off the board of the person it
    # belongs to.
    board=$(get "/api/chores/board/for-member?memberId=$EMILY_ID")
    still_hers=$(echo "$board" | card_state "$shared")
    if [ "$still_hers" = "done" ]; then
        pass "she still sees the job on her own board, ticked"
    else
        fail "she still sees the job on her own board, ticked" "her card came back '$still_hers'"
    fi

    # ---- and now the second member, which is the whole point of this section ----

    me=$(sign_in "$PAPPA_ID" 1234)
    if echo "$me" | jq -e '.memberId' >/dev/null 2>&1; then
        before_owed=$(owed_for "$PAPPA_ID")

        # The board has to agree with the rule. If the card is still sitting there it looks like work
        # he can do, and the only way to find out otherwise is to press it and be refused — which on
        # the kitchen tablet reads as the app being broken rather than as the job being finished.
        his_board=$(get "/api/chores/board/for-member?memberId=$PAPPA_ID")
        if echo "$his_board" | jq -e --arg c "$shared" 'any(.data[]; .choreId == $c) | not' >/dev/null 2>&1; then
            pass "the finished job is off Pappa's board"
        else
            fail "the finished job is off Pappa's board" \
                "it is still being offered to him, so he will tap a card that is going to refuse him"
        fi

        his=$(post /api/chores/complete "{\"memberId\":\"$PAPPA_ID\",\"choreId\":\"$shared\"}")
        his_message=$(echo "$his" | jq -r '.validationResults[0].message // empty')
        if echo "$his" | refused_by_validation; then
            pass "and his attempt at the same job is refused: \"$his_message\""
        else
            fail "a second member cannot be paid for the same job" "$(echo "$his" | verdict)"
            info "This is the money defect. One dishwasher, two people, two payments — and nothing"
            info "in the model can take an over-credit back, so it is owed for good."
        fi

        if [ -n "$his_message" ] && [ "$his_message" != "$own_message" ]; then
            pass "and it says the house no longer needs it rather than that he already did it"
        else
            fail "the two refusals say different things" \
                "own repeat said \"$own_message\", second member said \"${his_message:-<nothing>}\""
        fi

        after_owed=$(owed_for "$PAPPA_ID")
        if [ -n "$before_owed" ] && [ "$after_owed" = "$before_owed" ]; then
            pass "Pappa is owed no more than before ($before_owed kr)"
        else
            fail "Pappa is owed no more than before" \
                "was ${before_owed:-<empty>}, now ${after_owed:-<empty>} — the refusal did not hold"
        fi
    else
        fail "Pappa signs in for the shared-work check" "$(echo "$me" | head -c 200)"
    fi
fi

# ---------------------------------------------------------------------------- and the other half
#
# ⚠️ UNRUN, all of it. The section above has at least been seen green; nothing below this line has
# been run against a stack in either direction, because the machine it was rewritten on had no ports
# free for one. Treat a pass here as unconfirmed. Plant the money defect by deleting the
# `is not { IsSharedWork: true }` early return from CompleteValidator's shared-work rule, which makes
# it refuse every second completion whether or not there is only one of the job, and «Pappa does his
# own and is paid too» is what should turn. Plant the board defect by dropping the
# `.Where(chore => chore.IsSharedWork)` from Board.SharedWorkDoneToday, and «it is still on Pappa's
# board» is what should turn. They are separate leaks and either can ship without the other.
#
# The regression control, and the direction a bad fix breaks. A fix that refused every open chore a
# sibling had touched would satisfy every check above and quietly halve what a household of two
# children earns, with nothing on any screen saying so.
#
# The chore is discovered rather than named, because naming one is what made this section unrunnable
# five days out of seven: it asked for «Sortere sokker» by title and that was a weekend chore, so on
# a weekday the control silently did not run. What it actually needs is a chore that is on today's
# board for two members, unlocked for both, work everybody owes separately, and worth money — money
# is the direction the leak breaks.
#
# All of that is in the board payload except "everybody owes it separately", which is absent on
# purpose: a card tells a member what a job gives, never that somebody else may take it first. So
# that one answer is read from the ChoreDefinition read model in Mongo, through the same door the
# member ids came through. It is independent of the rule under test — IsSharedWork is projected
# straight off ChoreDefined and no completion ever writes it — which is what keeps this a control
# rather than the rule marking its own work.

head1 "Work that is everybody's own is still paid to each of them"

# Which chores the household needs done only once, as `<chore-id> true|false`, one to a line. The
# collection is found by the field rather than by name for the reason the database above is found by
# contents: a rename must not quietly turn this control into "nothing to check". Concatenated onto a
# string because the key is a BSON binary UUID and prints as UUID('…') otherwise, and grepped into
# shape so that a lookup which answered something else entirely cannot be mistaken for an answer.
chore_sharing() {
    docker exec "$CHRONICLE" mongosh "$STORE_DB" --quiet --eval \
        'db.getCollectionNames()
            .filter(name => db.getCollection(name).findOne({ isSharedWork: { $exists: true } }) !== null)
            .slice(0, 1)
            .forEach(name => db.getCollection(name)
                .find({}, { isSharedWork: 1 })
                .forEach(chore => print("" + chore._id + " " + (chore.isSharedWork === true))));' \
        2>/dev/null |
        tr -d '\r' |
        grep -E '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12} (true|false)$'
}

sharing=$(chore_sharing | jq -R -s '
    split("\n")
        | map(select(length > 0) | split(" ") | {key: (.[0] | ascii_downcase), value: (.[1] == "true")})
        | from_entries')
sharing_count=$(printf '%s' "$sharing" | jq 'length' 2>/dev/null)
[ -z "$sharing_count" ] && sharing_count=0

# One sign-in for both boards: anyone in the household may read anyone's board, deliberately, and
# reading his as her is a smaller lie about what the app does than signing in twice would suggest.
sign_in "$EMILY_ID" 1234 >/dev/null
her_board=$(get "/api/chores/board/for-member?memberId=$EMILY_ID")
his_board=$(get "/api/chores/board/for-member?memberId=$PAPPA_ID")

boards_loaded=false
if echo "$her_board" | jq -e '.isSuccess == true' >/dev/null 2>&1 &&
    echo "$his_board" | jq -e '.isSuccess == true' >/dev/null 2>&1; then
    boards_loaded=true
fi

selection=""
if [ "$boards_loaded" = true ]; then
    selection=$(jq -n --argjson hers "$her_board" --argjson his "$his_board" --argjson sharing "$sharing" '
        # Locked teasers ride along in the payload and ignore the weekday schedule, so a card with
        # levels still to climb is not work anybody is being offered today.
        def due: [.data[]? | select(.levelsUntilUnlocked == 0) | {
            choreId: (.choreId | ascii_downcase),
            title: .title,
            reward: (.reward // 0),
            isDone: .isDone
        }];
        ($hers | due) as $hers
        | ($his | due) as $his
        | ($his | map({key: .choreId, value: .isDone}) | from_entries) as $hisDone
        # Bound to $card because a pipe rebinds `.`: inside `$sharing | has(.choreId)` the input is
        # $sharing, so .choreId is read off the map rather than off the card. It throws rather than
        # answering wrongly, which is the good version of this mistake, and it was caught that way.
        | {
            # A chore on her board that the definitions said nothing about means the lookup found
            # the wrong collection. Reported rather than shrugged at: `$sharing[.choreId] | not`
            # would call every unknown chore everybody-owns-their-own, which is the same mistake
            # `// empty` makes about false, and it would pick a shared chore for a control whose
            # whole claim is that the chore is not shared.
            unknown: [$hers[] | . as $card | select($sharing | has($card.choreId) | not) | .title],
            ours: [$hers[] | . as $card
                | select(($hisDone | has($card.choreId)) and $sharing[$card.choreId] == false)]
        }
        | {
            unknown: .unknown,
            ours: [.ours[].title],
            # His, not hers: he is the second member, and the control is a claim about what the
            # second member is still allowed to earn.
            chosen: ([.ours[] | select($hisDone[.choreId] == false)]
                | sort_by([-.reward, (.title | ascii_downcase)])
                | first)
        }')
fi

unknown=$(printf '%s' "$selection" | jq -r '.unknown | join(", ")' 2>/dev/null)
ours=$(printf '%s' "$selection" | jq -r '.ours | join(", ")' 2>/dev/null)
chosen=$(printf '%s' "$selection" | jq -r '.chosen.choreId // empty' 2>/dev/null)
chosen_title=$(printf '%s' "$selection" | jq -r '.chosen.title // empty' 2>/dev/null)
chosen_reward=$(printf '%s' "$selection" | jq -r '.chosen.reward // 0' 2>/dev/null)

if [ "$boards_loaded" != true ]; then
    hers_verdict=$(echo "$her_board" | jq -c '{isSuccess,hasExceptions}' 2>/dev/null)
    his_verdict=$(echo "$his_board" | jq -c '{isSuccess,hasExceptions}' 2>/dev/null)
    fail "both boards load for the everybody's-own control" \
        "hers ${hers_verdict:-<unreadable>}, his ${his_verdict:-<unreadable>}"
elif [ -z "$selection" ]; then
    fail "the two boards can be compared" "the board payload did not read as the expected shape"
elif [ "$sharing_count" -eq 0 ]; then
    trouble="$(chronicle_trouble)"
    info "no chore definitions came back, so one job cannot be told apart from work everybody owes"
    info "separately, and this control did not run."
    if [ -n "$trouble" ]; then
        info "$trouble"
    else
        info "'$STORE_DB' via '$CHRONICLE' holds no collection with an isSharedWork field on it."
    fi
elif [ -n "$unknown" ]; then
    info "the chore definitions in '$STORE_DB' do not cover Emily's board ($unknown), so which of"
    info "her chores are one job cannot be told and this control did not run. The lookup is reading"
    info "the wrong collection — set STORE_DB, or reseed."
elif [ -z "$chosen" ]; then
    if [ -z "$ours" ]; then
        info "everything due on both boards today is one job the household needs done once, so there"
        info "is nothing here that two members may both be paid for and this control did not run."
        info "The seed has to carry at least one unshared chore due every day — «Sortere sokker» is"
        info "the one — or this control is only runnable on the days that chore happens to fall on."
    else
        info "Pappa has already done today's unshared work ($ours), so there is nothing left he can"
        info "be paid for and this control did not run. It needs work he has not done today:"
        info "For a disposable dev seed: ./scripts/dev.sh reset"
    fi
else
    info "using \"$chosen_title\" — $chosen_reward kr, and everybody has their own"

    her_before_owed=""
    her_state=$(echo "$her_board" | card_state "$chosen")
    if [ "$her_state" = "done" ]; then
        info "Emily has already done hers today, so her half is skipped"
    else
        her_before_owed=$(owed_for "$EMILY_ID")
        hers=$(post /api/chores/complete "{\"memberId\":\"$EMILY_ID\",\"choreId\":\"$chosen\"}")
        if echo "$hers" | accepted; then
            pass "Emily does her own and it is accepted"
        else
            fail "Emily does her own and it is accepted" "$(echo "$hers" | verdict)"
        fi
    fi

    # The board half, and the exact inversion of the check in the section above: a finished shared
    # job leaves everybody else's board, and work everybody owes separately must not. A card that
    # vanishes here costs the same as a payment that never arrives — the job is simply gone from the
    # day of everybody who did not get to it first, and nothing explains where it went.
    his_board=$(get "/api/chores/board/for-member?memberId=$PAPPA_ID")
    his_state=$(echo "$his_board" | card_state "$chosen")
    if [ "$his_state" = "not-done" ]; then
        pass "it is still on Pappa's board after Emily has done hers"
    else
        fail "it is still on Pappa's board after Emily has done hers" "his card came back '$his_state'"
        info "The board's shared-work filter has leaked into work everybody owes separately."
    fi

    # Read after the board round trip above, which is what makes this a reading of a projection that
    # has demonstrably caught up rather than one that might not have.
    if [ -n "$her_before_owed" ] && [ "$chosen_reward" != "0" ]; then
        her_after_owed=$(owed_for "$EMILY_ID")
        her_expected=$((her_before_owed + chosen_reward))
        if [ "$her_after_owed" = "$her_expected" ]; then
            pass "and she is owed $chosen_reward kr more for it ($her_before_owed → $her_after_owed)"
        else
            fail "and she is owed $chosen_reward kr more for it" \
                "was $her_before_owed, expected $her_expected, got ${her_after_owed:-<empty>}"
        fi
    fi

    me=$(sign_in "$PAPPA_ID" 1234)
    if echo "$me" | jq -e '.memberId' >/dev/null 2>&1; then
        before_owed=$(owed_for "$PAPPA_ID")

        his=$(post /api/chores/complete "{\"memberId\":\"$PAPPA_ID\",\"choreId\":\"$chosen\"}")
        if echo "$his" | accepted; then
            pass "and Pappa does his own and is paid too"
        else
            fail "and Pappa does his own and is paid too" "$(echo "$his" | verdict)"
            info "The shared-work rule has leaked into work everybody owes separately. A household of"
            info "two is now earning half of what it should, and no screen anywhere says so."
        fi

        his_board=$(get "/api/chores/board/for-member?memberId=$PAPPA_ID")
        his_state=$(echo "$his_board" | card_state "$chosen")
        if [ "$his_state" = "done" ]; then
            pass "his own card is ticked on his own board"
        else
            fail "his own card is ticked on his own board" "his card came back '$his_state'"
        fi

        after_owed=$(owed_for "$PAPPA_ID")
        if [ "$chosen_reward" = "0" ]; then
            info "\"$chosen_title\" is a plikt and pays nothing, so the money half could not be checked"
        elif [ -n "$before_owed" ] && [ -n "$after_owed" ]; then
            expected=$((before_owed + chosen_reward))
            if [ "$after_owed" = "$expected" ]; then
                pass "and it reached his balance, in full ($before_owed → $after_owed)"
            else
                fail "and it reached his balance, in full" \
                    "was $before_owed, expected $expected, got $after_owed"
            fi
        else
            fail "and it reached his balance, in full" \
                "was ${before_owed:-<empty>}, now ${after_owed:-<empty>}"
        fi
    else
        fail "Pappa signs in for the everybody's-own control" "$(echo "$me" | head -c 200)"
    fi
fi

# ---------------------------------------------------------------------------- the rule that guards a payout

head1 "A payout cannot exceed what is owed"

me=$(sign_in "$PAPPA_ID" 1234)
if echo "$me" | jq -e '.memberId' >/dev/null 2>&1; then
    pass "Pappa signs in as a parent"
else
    fail "Pappa signs in as a parent" "$(echo "$me" | head -c 200)"
    exit 1
fi

owed=$(owed_for "$EMILY_ID")
if [ -n "$owed" ] && [ "$owed" -gt 0 ]; then
    info "Emily is owed $owed kr"

    over=$(post /api/rewards/pay-out "{\"memberId\":\"$EMILY_ID\",\"amount\":$((owed + 1)),\"kind\":\"Cash\"}")
    if echo "$over" | refused_by_validation; then
        pass "settling $((owed + 1)) kr is refused: \"$(echo "$over" | jq -r '.validationResults[0].message')\""
    else
        fail "settling more than is owed is refused" "$(echo "$over" | verdict)"
    fi

    # A payload with no settlement kind is what a phone left open on an older bundle sends, and the
    # honest answer is a refusal: filing it under a guess would have the app assert that coins
    # changed hands when nobody said so. This one is checked over real HTTP rather than only in the
    # harness because the enum crosses a JSON boundary on the way in — an absent property and an
    # unrecognised one are the same thing to a validator and very different things to a serializer.
    unsaid=$(post /api/rewards/pay-out "{\"memberId\":\"$EMILY_ID\",\"amount\":1}")
    if echo "$unsaid" | refused_by_validation; then
        pass "settling without saying how is refused: \"$(echo "$unsaid" | jq -r '.validationResults[0].message')\""
    else
        fail "settling without saying how is refused" "$(echo "$unsaid" | verdict)"
        info "An unsaid kind reaching the event store records a handover nobody asserted."
    fi

    # The refusal above is necessary but not sufficient, and this is the asymmetry that matters: if
    # the injected MemberStanding arrived as a default rather than materialized, Owed() would be 0 and
    # *every* payout would be refused — the rule would look like it was working while actually failing
    # closed on every real settlement. Only an accepted payout tells the two apart.
    ok=$(post /api/rewards/pay-out "{\"memberId\":\"$EMILY_ID\",\"amount\":1,\"kind\":\"Cash\"}")
    if echo "$ok" | accepted; then
        pass "settling 1 kr is accepted, so the standing is materialized rather than defaulted"
    else
        fail "settling 1 kr is accepted" "$(echo "$ok" | verdict)"
        info "Refusing a payout well inside the balance is the fail-closed shape of this defect."
    fi

    # The reason the settlement kind exists: the queue used to rot on the Saturdays when nobody had
    # coins. Recorded end to end rather than only in the harness, and the balance is read again
    # afterwards — a kind that quietly failed to discharge the debt would leave the child chased for
    # money the household has already set aside for her. ONE POT: this must move the balance by
    # exactly as much as the cash settlement above did.
    before=$(owed_for "$EMILY_ID")
    saved=$(post /api/rewards/pay-out "{\"memberId\":\"$EMILY_ID\",\"amount\":1,\"kind\":\"Savings\"}")
    if echo "$saved" | accepted; then
        pass "settling 1 kr into savings is accepted, so the queue can be cleared without coins"
    else
        fail "settling 1 kr into savings is accepted" "$(echo "$saved" | verdict)"
    fi

    # Polled rather than slept: the projection is asynchronous, and a fixed pause is either wasted
    # time or a flake depending on the machine. Bounded, so a settlement that never lands fails the
    # check instead of hanging the suite.
    after=""
    for _ in 1 2 3 4 5 6 7 8 9 10; do
        after=$(owed_for "$EMILY_ID")
        [ "${after:-x}" != "${before:-y}" ] && break
        sleep 1
    done

    if [ -n "$before" ] && [ -n "$after" ] && [ "$after" -eq $((before - 1)) ]; then
        pass "money put away comes off the one balance exactly as coins do ($before → $after)"
    else
        fail "money put away comes off the one balance exactly as coins do" \
            "owed went from '${before:-<empty>}' to '${after:-<empty>}', expected $((${before:-0} - 1))"
        info "A settlement kind that does not discharge the debt is a second pot, and two pots disagree."
    fi
else
    info "Emily is owed nothing, so the payout rules cannot be checked"
    fail "Emily has a balance to settle" "owed came back as '${owed:-<empty>}'"
fi

# ---------------------------------------------------------------------------- verdict

head1 "Result"
printf '  %d passed, %d failed\n\n' "$PASSED" "$FAILED"
[ "$FAILED" -eq 0 ] || exit 1
