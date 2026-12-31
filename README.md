# Moonlight Field Guide

A cozy 3D night walk in the browser. You carry a lantern, a fox walks beside you, and thirty shy animals are hiding in six places. Read the clues, freeze when an animal looks up, and bring everyone home to a sanctuary that grows.

**Play:** https://mattbo-dev.github.io/game-moonlight-field-guide/

It runs on phones, tablets and computers. There is nothing to install and no account.

## On the Home Screen

On an iPhone or iPad, open the link in Safari and tap **On My Home Screen** on the cover. The game shows the steps for that device. From its own icon it fills the whole screen, and Safari does not clear its save.

On Android it is behind the little phone on the main menu.

## How it is made

Plain HTML, CSS and JavaScript with [three.js](https://threejs.org) r160, and no build step: put this folder on any web server and open `index.html`. The animals, the places and the music are all made in code.

The guide is saved on the device itself, in the browser's own storage.

## Credits

- three.js, MIT License (see [lib/LICENSES.txt](lib/LICENSES.txt))
- Fonts: Berkshire Swash and Delius, from Google Fonts
