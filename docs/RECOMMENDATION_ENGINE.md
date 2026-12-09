# Recommendation engine

Job seekers can open **Recommended for you**, update matching preferences in **Profile**, expand the score breakdown, save a result or browse every public listing. The assistant can open recommendations in English, Telugu and Hindi. From a job details page, it can read a score and matched factors from the signed-in seeker's explanation endpoint.

The engine compares explicit profile preferences with current PostgreSQL listings. It is deterministic content-based matching. It uses the job's required skills, responsibilities, category and other recorded fields and handles common English, Telugu and Hindi terms through a small synonym dictionary. The present job editor and schema record required skills. The engine can accept preferred skill tags if they become available, while it already compares qualifications and responsibilities for preferred experience described in original listing text.

Only visible, published listings from verified providers with active accounts, positive vacancies and future deadlines are included. Plausible jobs remain browsable even with low recommendation scores. With no usable factors, results appear in newest-first order with no score. Descriptions, job titles and skill names remain in their original language.

See [the scoring formula](MATCHING_ALGORITHM.md) and [fairness safeguards](ALGORITHM_FAIRNESS.md).
