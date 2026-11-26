# Redesign conflicts

Places where a board and the data, the code or the rules disagree. The run records them and follows the
existing rule or schema; it never silently presents the old design as the new one. For you to resolve.

| # | Board | Disagrees with | What the plan does |
|---|---|---|---|
| C1 | My profile: work type is multi-select | `candidate_profiles.work_type` stores one value | keeps one value (016) |
| C2 | Vacancy: Benefits cards | no benefits field exists | not built, queued (012 T008) |
| C3 | My applications: "Reply by email" | notification data has no reply address | not built (017) |
| C4 | Response templates: "Used N times" | no usage data | not built (023) |
| C5 | Company profile: dated "reviewed" step | only `verified_at` is stored | no date on that step (022) |
| C6 | Account settings: tabs as page anchors | separate routes for profile and password | tabs link to the routes (018) |
| C7 | Buttons: white on `#FB3D46` is about 3.7:1 | WCAG 2.2 AA for text under 18.66 px bold; design-rules fixes the red | 56 px label enlarged; smaller buttons queued (006 T008) |
| C8 | Boards use Space Grotesk and JetBrains Mono | `tokens.md` lists Inter and Playfair | fonts added; `tokens.md` is not edited by a run |
| C9 | Footer: About, Privacy, Become a sponsor | no About, Privacy or sponsor page exists | the three links point home (024) |
| C10 | App sidebar: "2 new" and "12 new" badges, employer company card (initials, name, Verified), "HR · Company" role line, profile hint naming a portfolio link | no unread counts, company or missing-field data reaches the shared page props; adding them is a backend change | badges and company card not drawn; role line reads "HR"; the profile hint is the board's static copy, shown while strength is under 100 (024) |
| C11 | Home: "All Moldova" region picker, "Verified company" line and "Full-time" tag on the ranked cards | no region filter exists, and `featured` carries neither company verification nor employment type; adding them is a backend change | the region is a static field (Moldova is the only region); the verified line and the Full-time tag are not drawn; the card shows the company city and the seniority and work-type tags it has (024) |
| C12 | Jobs: the "Matching on" aside, "ranked by your match" and the score ring are drawn for every visitor with sample data; the seniority list marks "your level"; salary from is a dropdown | the aside and score exist only for a signed-in candidate with a profile (spec 009, 011); the option list has no per-option hint; "salary from" filters by a typed number | the aside, ring and "ranked by your match" appear only with real data; no "your level" hint; "salary from" stays a number field in the board's filter chip style; skill tags follow the board's three tags so guests still see the stack; the aside always carries the `kw` legend (024) |
