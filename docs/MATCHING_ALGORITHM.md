# Matching algorithm

| Factor | Weight |
| --- | ---: |
| Skills | 30% |
| Interests and category | 20% |
| Location | 15% |
| Employment type, work mode and schedule | 10% |
| Education | 10% |
| Experience | 5% |
| Optional workplace facilities | 10% |

For each comparable factor, the engine assigns a value from zero to one. The score is 100 times the sum of weight multiplied by factor value divided by the sum of comparable weights, rounded to the nearest whole number. Empty inputs and unknown listing values are omitted where the factor cannot be compared. Results sort by score, then publication time and job ID, newest first. A null score has no measurable compatibility and sorts after scored results.

For example, a music teacher matches a candidate's music skill (30) and arts category (20) but is outside their preferred city (15). With no other usable factors, the score is 100 × (30 + 20) ÷ (30 + 20 + 15), rounded to 77%. If a requested facility has no recorded status, it adds zero weight to both sums. If it is confirmed available, the score becomes 100 × 60 ÷ 75 = 80%. If confirmed unavailable, the result is 100 × 50 ÷ 75, rounded to 67%.

Skill and interest phrases compare against required skills, responsibilities, qualifications and title using normalized whole phrases and a small multilingual synonym dictionary. Category, employment type and work mode use explicit preferences. Comparable components within a factor are averaged. Education and explicitly entered years of experience affect compatibility only. No formal education and zero experience requirements are compatible with any supplied education or experience within that dimension. No experience is inferred from a free-text résumé or profile.

The job eligibility rules apply independently of scores. The engine has no learning loop, prediction probability or accuracy metric.
