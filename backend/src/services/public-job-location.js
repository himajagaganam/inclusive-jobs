// Only a recognized city or Remote is exposed for household and individual listings.
const cities = 'Hyderabad|Bengaluru|Bangalore|Chennai|Kochi|Pune|Surat|Mumbai|New Delhi|Delhi|Kolkata|Ahmedabad|Jaipur|Lucknow|Visakhapatnam|Vijayawada|Coimbatore|Madurai|Mysuru|Thiruvananthapuram|Patna|Bhubaneswar|Noida|Gurugram|Indore|Nagpur|Remote|హైదరాబాద్|हैदराबाद';

export const publicLocation = String.raw`CASE
  WHEN o.provider_type IN ('household','individual')
    THEN COALESCE((regexp_match(j.location, '\m(${cities})\M', 'i'))[1], 'Not specified')
  ELSE j.location
END AS location`;
