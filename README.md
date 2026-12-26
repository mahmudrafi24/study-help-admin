# StudyHelp · Admin website

This Next.js App Router frontend uses React client components and keeps the existing hash links.

## Local development

Use Node.js 22 or newer and npm. Follow the [backend setup](https://github.com/mahmudrafi24/study-help-backend#local-setup) to run the API and create the first administrator.

```sh
npm ci
npm run dev
```

Open http://localhost:5174. The API defaults to http://localhost:8000. To override it, set `NEXT_PUBLIC_API_URL` in `.env.local` and restart the development server.

Use Exam bank to draft, publish, edit or remove timed exams. Add four distinct options and a worked explanation per question. Saving with Published to students checked makes an exam available on the [student site](https://github.com/mahmudrafi24/study-help). Attempts displays scores. Students controls access and suspension.

## Deployment

Set `NEXT_PUBLIC_API_URL` to the HTTPS API origin without a trailing slash before running `npm run build`. Publish the contents of `out/` at the site root. Rebuild whenever the API origin changes. Set `ADMIN_ORIGIN` on the API to this site's exact origin and `adminURL` in the student website to this site's URL. Never store credentials in the frontend.

## Design

Adapted from [Secure Course (Community)](https://www.figma.com/design/VFVNL9xqpThztQvQFB76u7/Secure-Course--Community-?node-id=0-1). The design's [login artwork](https://unsplash.com/photos/75xPHEQBmvA) and exported icons are local. Account initials replace the sample profile photo. The interface uses Abril Fatface, Poppins and Roboto from Google Fonts with licenses in assets. Each website includes a copy of the shared UI and styles so it can ship independently.
