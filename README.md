# StudyHelp · Admin website

[Run all three projects locally](https://github.com/mahmudrafi24/study-help-backend#local-setup) or serve this directory with `python3 -m http.server 5174 --bind 127.0.0.1`. Open http://localhost:5174 with the API running. Create the first administrator through the API project's command line.

Use Exam bank to draft, publish, edit or remove timed exams. Add four distinct options and a worked explanation per question. Saving with Published to students checked makes an exam available on the [student site](https://github.com/mahmudrafi24/study-help). Attempts displays scores. Students controls access and suspension.

Deploy as a static site without a build step. Set apiURL in config.js to the HTTPS API origin without a trailing slash. Set ADMIN_ORIGIN on the API to this site's exact origin and adminURL in the student website to this site's URL. Never store credentials in the frontend.

## Design

Adapted from [Secure Course (Community)](https://www.figma.com/design/VFVNL9xqpThztQvQFB76u7/Secure-Course--Community-?node-id=0-1). The design's [login artwork](https://unsplash.com/photos/75xPHEQBmvA) and exported icons are local. Account initials replace the sample profile photo. The interface uses Abril Fatface, Poppins and Roboto from Google Fonts with licenses in assets. Each website includes a copy of the shared UI and styles so it can ship independently.
