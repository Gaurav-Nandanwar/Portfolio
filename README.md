# Gaurav Nandanwar — React Native App Developer

A personal portfolio with a cinematic curved-word intro, a glass-inspired interface, a Three.js sphere field, and scroll-responsive motion.

## Run locally

From this directory, start a static server so browser ES modules and the Three.js import map work:

```bash
python3 -m http.server 4173
```

Open [http://localhost:4173](http://localhost:4173). Google Fonts and Three.js are loaded from their public CDNs.

## Deploy to Netlify

This is a static site and does not need a build command. `netlify.toml` configures Netlify to publish the project root.

For a Git-based deployment, connect the repository in Netlify and leave the build command empty. The publish directory is set to `.` by the configuration. You can also deploy the project folder directly with Netlify Drop.

## Structure

```text
index.html
assets/
  Gaurav-Nandanwar-Resume.pdf   # Downloadable resume
  projects/                     # Optional project screenshots
css/
  styles.css
  responsive.css
  themes.css
  words-preloader.css
js/
  main.js
  config.js
  navigation.js
  animations.js
  projects.js
  contact.js
  theme.js
  three-scene.js
  words-preloader.js
```

Project cards use custom CSS device mockups until screenshots are supplied. Links for GitHub and Instagram are omitted until real profile URLs are known. The verified LinkedIn URL and personal details are in `js/config.js`.

The contact form validates fields in the browser and, by default, composes an email through the visitor's default email application. To submit messages to a backend, set `contactEndpoint` in `js/config.js` to an endpoint that accepts a JSON `POST` with `name`, `email`, `subject`, and `message`. No endpoint is configured by default. Theme and manually selected motion preferences are stored in local storage; when motion has not been set, the operating-system preference is followed.
