# Assignment algorithms

Two algorithms assign students to destinations from the same rankings. The administration can run both on the same cohort and compare the results. The choice of algorithms is in [ADR 0012](../adr/0012-assignment-algorithms.md); how each destination ranks its applicants is in [Rules engine](rules-engine.md#ranking).

The code is in `packages/domain/src/assignment`. Both algorithms take the students' wishes, each destination's ranking of its eligible applicants and its seats, and give each student one destination or none. A student who obtains none of their wishes stays unassigned.

## Gale-Shapley

Students propose. Each student applies to their best remaining wish. A destination holds its best applicants up to its seats and turns the others away, and they apply to their next wish. A held student can still lose the place to a better one. The assignment is final when nobody has an application left to make.

- **Stable:** no student and destination would both prefer each other to what they got.
- **Best for students:** no other stable assignment gives any student a better wish.
- **Safe to answer honestly:** a student never gains by hiding their real order of wishes.

## Boston

Also called immediate acceptance. In round 1 every student applies to their first wish, and destinations admit by rank until their seats are filled. These places are final. In round 2 the unassigned students apply to their second wish for the seats left, and so on. A wish the student is not eligible for still uses up its round.

More students get their first wish, but a student can lose a place to a lower-ranked one who wished it earlier. Students can therefore gain by not wishing a popular destination first.

## A worked example

Three destinations with one seat each:

| Student | Wishes |
|---|---|
| s1 | X |
| s2 | X, then Y |
| s3 | Y, then Z |

| Destination | Ranking |
|---|---|
| X | s1, s2 |
| Y | s2, s3 |
| Z | s3 |

**Gale-Shapley:** s1 and s2 apply to X, which keeps s1. s3 applies to Y and is held. s2 then applies to Y, which prefers s2 and turns s3 away. s3 applies to Z. Result: s1 at X, s2 at Y, s3 at Z.

**Boston:** in round 1, X admits s1 and Y admits s3, for good. In round 2, s2 applies to Y, which is full. Result: s1 at X, s3 at Y, and s2 unassigned, although Y ranks s2 above s3.

## Stability check

Every run counts its blocking pairs. A student and a destination form one when the student is eligible there, prefers it to what they got, and the destination has a free seat or admitted someone it ranks lower. In the example, Boston leaves one: s2 and Y. Gale-Shapley always leaves 0.

The check shares no code with the algorithms. On 300 small random markets, tests compare Gale-Shapley and the check with an exhaustive search, and Boston with a separate step-by-step version.

## Reasons for missed wishes

A student gets one reason for each wish ranked above the one they obtained. No reason names another student.

| Reason | When | What it gives |
|---|---|---|
| `threshold` | The student is not eligible | Each failed threshold, with the value and the limit |
| `no_seats` | The destination offers no seats | |
| `score` | Everyone admitted ranks above the student | Both scores, and the tie-break that decided when they are equal |
| `earlier_round` | Boston only: the student ranks above someone admitted, but the last seat went before they applied | Both scores and that round |
| `same_round` | Boston only: the student ranks above someone admitted earlier, but lost the last seat to a better-ranked student in their own round | The round, both scores for that round, and the tie-break that decided when they are equal |

## Complexity

For *n* students with *w* wishes each, at most *q* seats per destination, and a configuration of *c* criteria and bonuses:

| Step | Time |
|---|---|
| Scoring all wishes | O(nwc) |
| Ranking all applicants | O(nw log n) |
| Gale-Shapley | O(nwq): each wish is proposed at most once, and inserted among the students held |
| Boston | O(nw²): each of the *w* rounds reads the rankings |
| Stability check | O(nw²) |

With five wishes and at most 20 seats, *w*, *q* and *c* are small constants, so ranking grows fastest with the number of students. For 1,000 students, scoring still takes most of the time.

## Comparison

### Protocol

- 1,000 students with five wishes each, and 100 destinations with 1,100 seats in total, 3 to 20 each. More selective destinations have fewer seats and higher requirements.
- **Balanced:** wishes are spread evenly over all destinations.
- **Oversubscribed:** 70% of the wishes go to 10 popular destinations, spread from the most selective to the least.
- Seed 1, and the example configuration of the tests.
- The time covers input checks, scoring, ranking, assignment, reasons and metrics, on the GitHub Actions runner that checks every pull request (`ubuntu-latest`). NFR-1 allows 5 seconds. Times come from one run on 2026-12-29, while other tests were running, so they show the order of magnitude and do not rank the algorithms.

These cohorts are synthetic. The comparison will be measured again on the generated cohort once it exists (M2).

To run it: `pnpm --filter @pmi/domain test`. The figures are printed in the log.

### Results

| Scenario | Algorithm | First wish | Unassigned | Mean rank obtained | Blocking pairs | Time |
|---|---|---|---|---|---|---|
| Balanced | Gale-Shapley | 40.5% | 23.3% | 1.90 | 0 | 167 ms |
| Balanced | Boston | 45.9% | 24.0% | 1.68 | 134 | 152 ms |
| Oversubscribed | Gale-Shapley | 17.7% | 48.4% | 2.62 | 0 | 64 ms |
| Oversubscribed | Boston | 20.8% | 48.4% | 2.53 | 81 | 114 ms |

- Boston gives more students their first wish, by 3 to 5 points, and a better mean rank.
- Its price is 81 to 134 cases where a student was passed over for a lower-ranked one. Each of them could rightly contest the result.
- The share of unassigned students is almost the same. About 150 students miss the thresholds of all five destinations they wished, so no algorithm can place them.
