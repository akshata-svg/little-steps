# Little Steps — Baby Care Information Website

A responsive multi-page website created for the Web Technology Lab (34261107) project allocation.

## Pages

- `BABYCARE.HTML` — home page
- `milestones.html` — milestone examples, age filter and link to the structured XML data
- `growth.html` — combined caregiver/child profile, daily care logs, immunization reminders and canvas growth dashboard
- `bedtime.html` — original bedtime stories, songs and rhymes with optional browser read-aloud
- `care-trackers.html` — redirect to the combined tracker dashboard for older links
- `checklists.html` — interactive daily checklist saved in the browser
- `feeding-sleep.html` — feeding, safer-sleep and support information
- `contact.html` — client-side form validation demonstration (does not send data)

Shared assets are in `styles.css` and `script.js`. `milestones.xml` contains the structured milestone data.

The growth tracker saves profile details, reminders and measurements in browser local storage on the current device. It does not recommend vaccine timing, calculate percentiles, or provide medical advice; enter details from your child's healthcare professional and review them with your care team.

Daily care logs save entries in browser local storage on the current device. The medication tracker only records information supplied by the caregiver and does not recommend medicines or doses.

## Run locally

Open `BABYCARE.HTML` in a browser. For local hosting from this folder, run:

```powershell
py -m http.server 8000
```

Then visit `http://localhost:8000/BABYCARE.HTML`.

## Project screenshots

Open each page in a browser and capture a full-page screenshot for the project report. Suggested captions:

1. Fig. 1: Little Steps baby care website home page
2. Fig. 2: Developmental milestones with age-range filter
3. Fig. 3: Interactive daily baby care checklist
4. Fig. 4: Feeding and safer-sleep information
5. Fig. 5: Combined growth and daily care tracker dashboard
6. Fig. 6: Bedtime stories, songs and rhymes
7. Fig. 7: Question form with client-side validation

The supplied project brief mentioned an attached front page, but no front-page attachment was present in the project files. Add the provided cover page to the report if it is available separately.

## Notes

The content is general educational information, not a substitute for medical advice. The question form is a front-end demonstration only; it has no backend and does not transmit or store form submissions.
