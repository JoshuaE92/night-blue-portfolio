# night blue

My portfolio, live at **[jestime.dev](https://jestime.dev)**. It's a personal site that feels like the old web: a starry background, a grey computer in the middle, and a lot of little things to click.

Plain HTML, CSS and JavaScript. No framework and no build step. GitHub Actions update the parts that change on their own (recently watched films, the update log and the pet's food).

**Run it:** `python3 tools/serve.py`, then open the address it prints.
**Test it:** `npm install`, then `npm test`. A real browser clicks through every page, also at random. What it checks: [tests/README.md](tests/README.md).
**Credits:** photos, icons and fonts are listed in [assets/CREDITS.md](assets/CREDITS.md).

---

# The design story

How each part ended up the way it is: what I was looking at, what I tried, and what I threw out. Some of this is still being built and isn't on the live site yet.

**Jump to:** [The loading screen](#the-loading-screen) · [The layout](#the-layout) · [The computer](#the-computer) · [The menu](#the-menu) · [Home](#home) · [The pet](#the-pet) · [The iPod](#the-ipod) · [Skills](#skills) · [Projects](#projects) · [Experience](#experience) · [Page to page](#page-to-page) · [Phones](#phones) · [What I learned](#what-i-learned)

## The loading screen
**Looking at:** [naviweb](https://naviweb.neocities.org) for the "press enter to power on" boot text, Gundam and Evangelion cockpits, the split screens anime uses when two people react at once, and Evangelion's red hexagon alarms.

**Tried:** four rough films that each showed "you are inside a giant robot" a different way: moving its hands, climbing in, building it part by part, and walls that turn into windows. Then a small panel that starts it, against a terminal that is already running.

**Didn't work:** building the robot part by part. Opening your eyes after you already clicked a button. Lifting your head twice. Looking around at the arms right after a cut that already showed them.

**Won:** the terminal, with the choice inside it: launch the robot, or go straight to the site. If you launch, every body part gets a split screen, you and the robot moving together. You are headed for the moon, the one-eyed robot says the coast is clear, and you crash land here by mistake.

**Later, color and sound.** The film looked all blue even where the paint was grey, because the lamps were blue too. White lamps fixed most of it. The paint follows the Gundam Mk-II (white and dark blue, a little brass and brick) in muted [Nord](https://www.nordtheme.com/docs/colors-and-palettes) colors. The sounds are slowed-down motors, clamps and cockpit buzzers, with near silence in space so the crash feels big.

**Didn't work:** three cats with jobs in the cockpit. Once the one-eyed robot was the one flying, they made no sense. Now there is one window and only he talks, in the asteroid game too, where he watches the nearest rock and complains when he gets hit.

**Later, sound on the start screen.** The first sounds were too beepy. Measured against real robot start-ups (Barbatos, Strike Freedom), the difference was clear: theirs are mostly deep bass, mine was nearly all beep. Now a heavy switch flips, a hum climbs, and every word of J.O.S.H. lands with its own low note. Pointing at a button got three rounds, each one deeper, and the deepest won.

**Later, sound in the launch film.** The arms and legs squealed: most of the motor sound sat above 6,000 Hz. Now every moment is a few real recordings, slowed down and layered: a garage door and train cars for the legs, a rifle bolt for the fingers, a stadium light switch for the eyes. The first try cut so much that steel sounded like wood, so the second put the middle back.

**Still to do:** a version for phones. It asks once. [Play it again](https://jestime.dev/?launch).

## The layout
**Looking at:** [papiermachelover](https://papiermachelover.neocities.org/home) for the machine in the middle, [velvetblue](https://velvetblue.neocities.org) for the black, blue and white, [petrapixel](https://petrapixel.neocities.org) for calm columns, and [warak](https://warak.neocities.org) for the spinning CD.

**Tried:** a menu on the left, then tabs on top. Home and About as two pages, then one. At one point every box had its own computer casing.

**Didn't work:** the casings. I wanted *one* computer around everything, with the page as its screen. A casing on every box was just noise.

**Won:** one machine in the middle, with the pet, CD and iPod floating in space around it.

## The name
**Looking at:** old Las Vegas casino signs with rows of bulbs, and the ad blimp in Blade Runner.

**Tried:** my name spelled in real NASA asteroids, a painted junk ship carrying a lit-up billboard, a casino arrow sign, and gold bulbs.

**Didn't work:** the painted ship looked out of place next to everything else. The first Vegas letters were blue on a blue sky, so they disappeared.

**Won:** letters cut from a photo of the old **Binion's Horseshoe** sign. O, S, H and E are the real ones, and the rest are built from pieces of them. Gray metal behind each letter makes it stand out. The T has a bad wire.

**What I kept from the asteroids:** how they drift apart around the cursor and glide back.

## The computer
**Looking at:** beige 90s monitors, the kind that sat next to a Windows 98 tower.

**Tried:** a Macintosh Classic first. Too square, too flat, too white.

**Won:** the **Wackintosh**, a real museum photo of an old monitor, turned grey, with a bitten pineapple for a logo.

**Saved for later:** turning the whole thing into a silver Y2K TV called the Phony, where every page is a disc you put in.

## The menu
This took the most tries of anything, 17 versions.

**Tried:** plastic keys under the screen, a Windows 98 taskbar, real monitor buttons, tape deck doors, brushed metal, and more.

**Didn't work:** the bars drawn with code looked like nothing in particular. The big shelf took over the page. A platform only makes sense at the bottom of a screen, not at the top.

**Won:** a small see-through glass dock like an early Mac, with a picture for each page. The real one is white glass at about 40%. Mine started out dark, and it only looked right once I matched that.

## Home
**Looking at:** papiermachelover again, for simple cards.

**Tried:** glossy "portal" boxes, and Home as a full Mac desktop with every section in its own window.

**Didn't work:** a Winamp-style player for recently watched films. Winamp itself is super cool, but I didn't like how mine looked, so I scrapped it.

**Now:** boxes that look like an old website, with an address bar. I'm still not sure this is the one.

## The pet
**Looking at:** the 1996 virtual pets, down to the 32 by 16 dot screen.

**The idea:** her name is Vivi, after my cat, and my GitHub commits feed her. If I stop coding, she falls asleep.

**Tried:** a shell drawn with code, then a photo of a real one from a museum. The photo stayed.

**Cut:** half the buttons. The original had eight because it had eight chores. Mine only keeps the ones that do something.

## The iPod
**Tried:** a music player in a program window, then an iPod standing up, then an iPod on its side that you can drag around.

**Then:** sideways lost. It looked perfect standing up on phones, and a real iPod stands up.

**Now:** it stands up, right against the bottom corner of the computer, in front of the CD.

**The earbuds:** real ones, cut out of photos, plugged into the top right where the jack is on a real iPod. First they floated straight up above it, but that was too much. Then a small tight coil. Now the cable lies in big loose loops next to it, like when you put them down. It works like the letters of my name: your cursor pushes it away and it drifts back. Drag the iPod and they trail behind.

## The update log
**Looking at:** the message signs road crews tow out to the highway. About 90 photos of them, plus the pages of the companies that make them. They all share the same parts: a black board that is nearly all lights, a few short lines of big letters, a solar panel on top, one pole, and a small trailer.

**The idea:** the same sign, but parked in space. Gray instead of construction orange.

**Tried:** the sign at the width of the old box. Then much bigger, which took over the whole side and pushed the page wider than the window. It ended up in between.

**Cut:** the pole and the trailer. The words are the part people need, and the wheels only crowded the CD.

**Now:** just the board from a real photo of a sign in Brighton, recolored, with its old message taken out. It floats a little to the left, over the edge of the computer, so it does not line up with the iPod. The new one is drawn light by light, with letters 5 lights wide and 7 high like on real signs. Long updates are split over a few boards, and it waits while your mouse is on it.

## Skills
**Looking at:** early 2000s fish tank games.

**The idea:** every fish is a skill, wearing its colors and logo. The more projects I used it in, the bigger the fish. Smaller skills are crabs, shrimp and seahorses.

**Didn't work:** all 28 at once. It was too cluttered.

**Then:** a sign under the glass listed every name. It worked, but it read like a menu, not like part of a fish tank.

**Also didn't work:** a steel drawer with little windows (you could not tell what it was), and a fish bag hung on the glass as the button (it was in the way).

**Won:** they take turns in the tank, and one button under the glass shows all 30, each in its own tied plastic bag like at a goldfish market. Pick a bag and that fish comes to the front. The bags are real photos.

## Projects
The biggest thing for me here was showing information in a way that's actually fun, or cool. I was just thinking about it and it kind of came to me: what if it was like a video game library? Or books on a shelf? That's where the whole idea came from.

So I went through a whole bunch of references. The one I really wanted was the Dance Dance Revolution song menu. I thought that would be so cool.

<img src="assets/readme/projects-ddr.webp" width="400" alt="the green song menu of Dance Dance Revolution Extreme: names on the right, the picked song on the left">

*Dance Dance Revolution Extreme (Konami), from [this video](https://www.youtube.com/watch?v=QXKAgyaZLeg)*

I even built one for my projects. But nah, it wasn't gonna work.

<img src="assets/readme/projects-song-list.webp" width="400" alt="my version: project names on a painted machine, with a stereo in the corner">

I wanted to do the Wii too, but that doesn't really make sense on a computer.

Then I saw the CDs, the way iTunes used to do it, and that was basically what I wanted. I kept thinking about those old video game menus where you can see all the games around each other as you click through them. This went perfectly with that.

<img src="assets/readme/projects-now.webp" width="400" alt="the page now: my projects as CD cases in a row, with their reflection under them">

From there it was mostly me trying to design the UI around it. I tried a moving wave, bars on the top and bottom, a metal strip like iTunes. Every time, it looked better when I took it off. Simple is better.

Then I had to decide on the content. An opened project used to have five tabs, and that was too many clicks. I looked at how [azizu.dev](https://azizu.dev/projects) splits it up: a summary, the key features, what it's built with, and the links. So now it's all one page. I also reworded every project to say what it is first, then the technical parts.

## Experience
**First version:** work badges hanging on lanyards that you flip over. I loved them, but they didn't fit the rest of the site.

**Looking at:** teenage bedroom photos, and games where you search a room for clues.

**Tried, in order:**
1. A bedroom wall with my own stuff mixed in. It looked cool, but it felt like an About page.
2. A plain wall with only the jobs. Better, but it was just a blank wall.
3. Stock photos of bedrooms. Too perfect. I wanted a picture someone took on an old camera.
4. A generated room. The first ones looked like a jail cell, so I added a bookshelf, a CD tower and a backpack.
5. A pinboard. The first one was ugly, the second was comically big, and the small one still wasn't it.

**The problem I kept hitting:** everything on the wall looked fake, because it was drawn with code. It was pure white, razor sharp and perfectly flat in a dark room. I tried making the paper look old, and it came out like ancient Egypt.

**What fixed it:** starting from photos of real things (a badge holder, lined paper, a sticky note) and only adding my words. Then matching the room's light, with a little blur and grain.

**My favorite part:** my shirt changes color on every badge. It's the same photo.

**Making it a game:** I remembered old point-and-click games from when I was a kid. The magnifying glass that lights up is from the Nancy Drew PC games. Dora's PC games did the same thing with an arrow. The black bar where I talk is from Crimson Room, with my face next to the words like in Ace Attorney. I ended up taking the face off. I also tried it with no bar, but the bar was better, so it stayed. The words were white like a boss fight in Dark Souls for a bit, but that looked too flat, so now they're skinny scratchy handwriting in light grey.

**Changed my mind on:** making everything pulse so people know what to click. Too much. Now one thing glows, slowly, until your first click.

## Page to page
**Looking at:** how other portfolios do addresses. [rauno.me](https://rauno.me), [paco.me](https://paco.me) and [joshwcomeau.com](https://www.joshwcomeau.com) give every page a clean one, like `/projects`. [bruno-simon.com](https://bruno-simon.com) is one world with one address.

**Tried:** a quick fade between full page loads.

**Didn't work:** it was still a reload. The name lit up from zero every time, the music stopped, and the address said `.html`.

**Won:** only the screen inside the computer changes now. The name, the pet and the iPod stay on, and every page still has its own address you can share.

## Phones

**Before:** on a phone the site was one long stack. No computer, no sign, and the pet, iPod and update log piled up under every page.

**Try 1:** the computer's monitor filled the phone. It worked, but a phone pretending to be a computer felt off. The water in the aquarium also looked bad: one stiff line that tipped over way too far.

**Try 2:** an old iPhone that filled the whole screen. I liked the apps, but space was gone, and the whole idea is a machine floating in space with my name over it.

**What won:** the same iPhone, a little smaller, floating in space. My name is above it, like it is above the computer.

**Looked at:** photos of the first iPhone and the 3G, and how [ryOS](https://os.ryo.lu) and [Poolsuite](https://poolsuite.net) turn into a small device on a phone. Icons are 57 units on the first iPhone, and [that number came out of a tapping game](https://blog.jim-nielsen.com/2019/how-apple-engineers-decided-the-app-icon-size-for-the-original-iphone/) its engineers made.

**How it's made:** the chrome, glass, speaker and home button are one real photo. It was taken from an angle, so [a script](tools/iphone.py) pulls the four corners straight first. A clean drawn iPhone was free to use too, but up close it looked fake.

- It opens on Safari with my page in it, because this is a website first. Copied from [a photo of Safari on a real first iPhone](https://lowendmac.com/2017/iphone-os-1-the-beginning-of-an-era/): title, address, "+" and reload. I had the arrows and bookmarks at the bottom too, but on one page they lead nowhere, so they went.
- Press the home button and you find the rest: every part of the site is an app.
- Nobody knows that button works until they press it. So it glows and says "press for more" next to it, until the first press. No pop-up, because [people skip those](https://medium.com/livefront/put-me-in-coach-marks-8146c61ca875).
- The icons are my own pictures under the round shine old icons had.
- Projects: swipe through the CD cases.
- Scroll past the iPhone and the head from The End of Evangelion rises, from any app. A long app scrolls inside the iPhone first, then the page moves on.
- The clouds are the website, like on the computer. The home screen is plain black, like it was on the first iPhone, so you can tell you left the website.

**The water, second time:** the surface is a row of 57 columns, each pulled by the ones next to it ([the idea](https://code.tutsplus.com/make-a-splash-with-dynamic-2d-water-effects--gamedev-236t)). Tilting only pushes at the two walls, so a wave has to travel across, hit the glass and come back. Under the surface is the tank's own picture upside down, because from inside a tank the water is a mirror.

## What I learned
- **Real photos beat code.** Nearly everything I drew with code got replaced by a picture of the real thing.
- **Find the reference first.** The fish tank worked because I knew what I was copying. The room took so many tries because I didn't yet.
- **Less at once.** The fish, the wall and the pulsing all got better when I took things away.
