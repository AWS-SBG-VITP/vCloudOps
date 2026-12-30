# ☁️ AWS SBG x VIT (vCloudOps) — Official Community Portal

> **"Architect the Cloud. Deploy the Future."**  
> The official AWS Student Builder Group at VIT Pune — building hands-on cloud, DevOps, and AI systems together.

[![Website](https://img.shields.io/badge/Website-awssbgvitp.in-FF9900?style=flat-square&logo=amazonaws&logoColor=white)](https://www.awssbgvitp.in/)
[![React](https://img.shields.io/badge/React-19.2.8-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.3.0-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3.3-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![GSAP](https://img.shields.io/badge/GSAP-3.15.0-0AE448?style=flat-square&logo=greensock&logoColor=white)](https://greensock.com/)
[![Phosphor Icons](https://img.shields.io/badge/Phosphor_Icons-2.1.10-6366F1?style=flat-square)](https://phosphoricons.com/)
[![Oxlint](https://img.shields.io/badge/Oxlint-1.81.0-F59E0B?style=flat-square&logo=rust&logoColor=white)](https://oxc.rs/)
[![Repository](https://img.shields.io/badge/GitHub-AWS--SBG--VITP-181717?style=flat-square&logo=github)](https://github.com/AWS-SBG-VITP/vCloudOps)

---

## 📖 Overview

**AWS SBG x VIT (vCloudOps)** is the official student-led Cloud Computing, DevOps, and AI community portal for **Vishwakarma Institute of Technology (VIT), Pune**, live at **[awssbgvitp.in](https://www.awssbgvitp.in/)**. The platform serves as the central hub for hands-on bootcamps, workshops, hackathons, cloud labs, and live infrastructure deployments.

## Planetary experience V2

Explore six destinations in a persistent WebGL sky. Saturn introduces the engineering pillars, the Moon explains the club's mission, Earth hosts events, Mars shows the team, Jupiter opens the gallery and Neptune covers recruitment.

- Use the wheel, arrow keys, vertical swipes, header or destination dots to travel. The selected planet stays in place while you read.
- Select a planet or press Enter. Fly over Saturn’s rings to its station, enter Jupiter’s observation deck or dock at Neptune’s launch station. Earth, Mars and the Moon have surface landings. Scroll to explore, then choose Undock, Take Off or Escape to return.
- Move a pointer or drag horizontally to disperse stars. Tap empty space for a ripple. The sound control remains opt-in.
- Share an orbit such as `/#events` or link directly to a surface such as `/events`. The recruitment alias `/apply` also works.

## Local development

Use Node.js 22.12+ or 24 and npm. Run the following commands from the repository root.

```sh
npm ci
npm run dev
```

The development server defaults to port 3000. Run the production checks before opening a pull request.

```sh
npm run lint
npm run roster:check
npm run build
npm run preview
```

Deploy the generated dist directory with SPA rewrites for the surface paths. Leave build output, installed dependencies and local environment files out of Git. VITE_SITE_URL sets the deployment origin for the existing SEO pipeline.

## Implementation

React 19, React Router, Vite and Tailwind CSS provide the application and layout. OGL and GLSL render the universe and analytical spheres. GSAP coordinates changes between orbit and native scrolling. The CSS fallback retains all destinations without WebGL.

The Events landing opens a 3D tour of the campus (`src/components/campus`). It loads only there, uses three.js and reads `src/data/events.js`: a past event appears in the room named in its `venueOrMode` (Classroom or New Seminar Hall), every upcoming one with a date in the Old Seminar Hall (Sharad Arena; the card and the stage screen change every `SLIDE_SECONDS` in `stops.js`, or with the arrows beside the screen), and everything you can sign up for at the canteen. The menu, map tags and cards mark each place as past, upcoming or register (`tag` in `stops.js`). A three-step guide (`CampusIntro.jsx`) opens on the first visit and again from the question mark button. An event can set `shortTitle` for the campus signs. The landing clip (`public/campus/landing-laptop.mp4` and `landing-phone.mp4`) follows the club rocket from space to the campus lawn while the live 3D loads behind it. Its last picture is the first view of the tour, so render the clips again if the ground stop in `engine/route.js` or the rocket in `engine/rocket.js` changes. Reduced motion skips the clip and the camera flights. The All events page (`EventsSection.jsx`) shows every event as a ticket. The header button and the last stop open it over the campus (`AllEvents.jsx`), and the picture on a ticket flies to the event's place. That picture is the first of the event's `photos` if it has any, otherwise the tour takes one of the place while it loads. The New Seminar Hall shows all `photos` of its event on a second screen next to the slide, five seconds each; without photos it has one screen. The same page without the campus is the backup for data saver and for devices that cannot run the tour. An event with a `registrationCloses` time is also in a pop-up on the home page (`EventPopup.jsx`), once per browser session. When that time has passed, it leaves the pop-up and the canteen, and its ticket says that registration is closed. A contest with online rounds can set `finals`, which replaces its date and venue once the first round (`calendarEnd`) is over. The map data is © OpenStreetMap contributors (ODbL) and the satellite pictures in the clip are from NASA EOSDIS GIBS, so keep both credits on the last tour card. Take Off launches the club rocket from its lawn before the flight back to orbit; with reduced motion the page leaves at once. After the first half second this is a clip too (`public/campus/takeoff-laptop.mp4` and `takeoff-phone.mp4`), because real clouds, air and motion blur are too heavy to draw live. It loads after the landing. If it is not there in time, or with data saver, the campus draws a simpler take off itself (`engine/launch.js`). Both ignite at the same moment, so keep `IGNITION` and `LAUNCH_SECONDS` there equal to the clip. The clips are made with the rocket of `engine/rocket.js`, which bakes its worn paint on the graphics card when the campus loads. The landing clip and the take off have sound, made by the browser itself (`src/utils/flightSound.js`), so there is no sound file. It follows the time of the picture, starts only after a click, tap or key, and has a button next to Skip that is remembered. If a new clip changes the touchdown, change `TOUCHDOWN` there.

See the [integration guide](docs/SPACE_BACKGROUND.md) for paths, asset generation, quality targets and test procedures. The original visual reference is [ASTRAL by Felipe Henrique](https://felipehdesign.com/labs/astral/).

## 🤝 Contribution Guidelines

1. **Branching Strategy**:
   - `main`: Production-ready code.
   - `<feature-or-contributor-branch>`: Feature and development branches.
2. **Commit Standard**: Follow [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat:` for new capabilities.
   - `fix:` for bug fixes.
   - `perf:` for performance optimizations.
   - `style:` for UI/CSS modifications.
   - `docs:` for documentation updates.
3. **Verification**: Always run `npm run lint` and verify build correctness prior to opening a pull request.

---

## 🔗 Links & Community

- **Website:** [awssbgvitp.in](https://www.awssbgvitp.in/)
- **AWS Builder Center:** [Student Builder x VIT Pune](https://builder.aws.com/connect/space/2efa3167-3e35-315f-968c-671760a05a75/student-builder-x-vit-pune)
- **Meetup:** [Join AWS SBG](https://www.meetup.com/aws-sbg-at-vishwakarma-university-pune-campus/welcome/join/)
- **GitHub:** [AWS-SBG-VITP](https://github.com/AWS-SBG-VITP)
- **LinkedIn:** [AWS SBG VIT](https://www.linkedin.com/company/awssbgvit)
- **Instagram:** [@awssbgvit](https://www.instagram.com/awssbgvit)
- **WhatsApp:** [Community](https://chat.whatsapp.com/DCksdZE5cH2ChTyDUolMAy)
- **Email:** [vcloudops@vit.edu](mailto:vcloudops@vit.edu)

---

## 📄 License

Maintained by the **AWS SBG x VIT (vCloudOps)** Community at VIT Pune.  
Built by students, for students.
