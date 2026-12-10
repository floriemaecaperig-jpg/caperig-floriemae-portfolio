JSON-Driven Personal Portfolio Website
Author: Florie Mae B. Caperig
Section: AIBJ1
Course: IT 110 – Final Project



Description
A personal portfolio website that presents my profile, skills, education, projects, and contact links. All portfolio content is stored in data/portfolio.json. JavaScript loads the file with fetch(), parses it with response.json(), and builds every section in the DOM, so adding a new project, skill, social link, or education record only requires editing the JSON file.


Technologies
- HTML5 (semantic elements: header, nav, main, section, article, footer)
- CSS3 (Flexbox, CSS Grid, media queries, CSS variables, 3D transforms)
- Vanilla JavaScript (fetch, DOM manipulation, try/catch)
- JSON (static data file)
- Google Fonts (Instrument Serif and Plus Jakarta Sans)
- GitHub and GitHub Pages


Features
- Content loaded from data/portfolio.json and rendered dynamically
- Loading message while data loads and a visible error message, with a "Try again" button, if loading fails
- Responsive layout for desktop, tablet, and mobile with no horizontal scrolling
- Mobile menu: a toggle button opens and closes a slide-in navigation drawer on small screens (Escape also closes it)
- Dark/light mode: a theme switch that remembers your choice with localStorage
- Project filter: filter buttons generated from the project categories in the JSON, plus "All"
- Back-to-top button: appears after scrolling down and returns to the top
- Active navigation: the menu link of the section currently on screen is highlighted, with smooth scrolling between sections
- 3D hover effects: the hero image area and the cards tilt with the mouse (turned off on touch screens and for users who prefer reduced motion)


Folder Structure
Caperig_FlorieMae_ AIBJ1/
├── index.html
├── README.md
├── data/portfolio.json
├── css/style.css
├── js/script.js
└── images/ (profile.jpg, project1.png to project5.png)


Links
Repository:https://github.com/floriemaecaperig-jpg/caperig-floriemae-portfolio
Live Site: https://floriemaecaperig-jpg.github.io/caperig-floriemae-portfolio/

Acknowledgements
Group projects: 
                EPILog System - Software Engineering Project (team of 3)
                Caraga Explore - ITE 18 Project (team of 2)
                Home Base - Startup Concept (team of 3)
                SideKonek - Startuo Concept (team of 3)
                

