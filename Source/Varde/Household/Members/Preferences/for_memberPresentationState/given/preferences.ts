/*
 * One builder for both halves of the panel, rather than two that have to agree.
 *
 * `memberPresentationState` and `memberPreferencesState` read the same twelve-dimension record, so a
 * second builder here would be a second answer to "what does a member's settings look like" — and
 * the two would drift on exactly the dimensions neither file is about, which is where the round-trip
 * specs do their work.
 */

export { preferences } from '../../for_memberPreferencesState/given/preferences';
