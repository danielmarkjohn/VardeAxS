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
#   docker compose up -d
#   dotnet run --project Source/Varde        # in another shell; wait for the seed to finish
#   scripts/smoke.sh
#
# Environment:
#   BASE_URL      default http://localhost:5000
#   CHRONICLE     docker container running Chronicle, default homeapp-chronicle-1
#   EMILY_ID / PAPPA_ID   skip the Mongo lookup and use these instead
#
# Requires the Development seed (three members, PIN 1234). Re-running on the same day is safe: the
# completion checks adapt to a board where today's work is already done.
#
# bash 3.2 compatible on purpose — macOS ships 3.2, so no mapfile and no readarray.

set -u

BASE_URL="${BASE_URL:-http://localhost:5000}"
CHRONICLE="${CHRONICLE:-homeapp-chronicle-1}"
COOKIES="$(mktemp -t varde-smoke)"
trap 'rm -f "$COOKIES"' EXIT

PASSED=0
FAILED=0

pass() { PASSED=$((PASSED + 1)); printf '  \033[32mPASS\033[0m  %s\n' "$1"; }
fail() { FAILED=$((FAILED + 1)); printf '  \033[31mFAIL\033[0m  %s\n' "$1"; [ $# -gt 1 ] && printf '        %s\n' "$2"; }
info() { printf '        %s\n' "$1"; }
head1() { printf '\n\033[1m%s\033[0m\n' "$1"; }

need() {
    command -v "$1" >/dev/null 2>&1 || { echo "smoke.sh needs '$1' on PATH." >&2; exit 2; }
}
need curl
need jq

# ---------------------------------------------------------------------------- the stack is up

head1 "The stack answers"

live=$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/health/live" 2>/dev/null || echo 000)
ready=$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/health/ready" 2>/dev/null || echo 000)

if [ "$live" = "204" ]; then pass "/health/live is 204"; else
    fail "/health/live is 204" "got $live — is the app running on $BASE_URL?"
    echo; echo "Nothing below can run without the app. Start it and try again." >&2
    exit 1
fi
# ready covers Chronicle and Mongo, so it is the one that fails when only the app is up.
if [ "$ready" = "204" ]; then pass "/health/ready is 204 (Chronicle and Mongo reachable)"; else
    fail "/health/ready is 204" "got $ready — docker compose up -d?"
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
        2>/dev/null \
        | tr -d '\r' \
        | grep -oE '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}' \
        | head -1
}

EMILY_ID="${EMILY_ID:-$(member_id Emily)}"
PAPPA_ID="${PAPPA_ID:-$(member_id Pappa)}"

if [ -z "$EMILY_ID" ] || [ -z "$PAPPA_ID" ]; then
    fail "found the seeded members" \
         "no Emily/Pappa in database '${STORE_DB:-<none found>}' via '$CHRONICLE' — has the seed run?"
    echo; echo "Set EMILY_ID and PAPPA_ID by hand to run against a non-seeded stack." >&2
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
    info "A 'cannot be converted' exception here means the event store predates a change to an"
    info "event's shape. Reseed it: docker compose down -v && docker compose up -d"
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
    info "Reseed for the full check: docker compose down -v && docker compose up -d"
else
    fail "there is a chore to complete" "the board came back with nothing due and nothing done"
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

    over=$(post /api/rewards/pay-out "{\"memberId\":\"$EMILY_ID\",\"amount\":$((owed + 1))}")
    if echo "$over" | refused_by_validation; then
        pass "settling $((owed + 1)) kr is refused: \"$(echo "$over" | jq -r '.validationResults[0].message')\""
    else
        fail "settling more than is owed is refused" "$(echo "$over" | verdict)"
    fi

    # The refusal above is necessary but not sufficient, and this is the asymmetry that matters: if
    # the injected MemberStanding arrived as a default rather than materialized, Owed() would be 0 and
    # *every* payout would be refused — the rule would look like it was working while actually failing
    # closed on every real settlement. Only an accepted payout tells the two apart.
    ok=$(post /api/rewards/pay-out "{\"memberId\":\"$EMILY_ID\",\"amount\":1}")
    if echo "$ok" | accepted; then
        pass "settling 1 kr is accepted, so the standing is materialized rather than defaulted"
    else
        fail "settling 1 kr is accepted" "$(echo "$ok" | verdict)"
        info "Refusing a payout well inside the balance is the fail-closed shape of this defect."
    fi
else
    info "Emily is owed nothing, so the payout rules cannot be checked"
    fail "Emily has a balance to settle" "owed came back as '${owed:-<empty>}'"
fi

# ---------------------------------------------------------------------------- verdict

head1 "Result"
printf '  %d passed, %d failed\n\n' "$PASSED" "$FAILED"
[ "$FAILED" -eq 0 ] || exit 1
