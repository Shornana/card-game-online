# Card Games Online

## Introduction

The purpose of this project is to implement either lesser-known or custom card games to the web. We will design
both a bot system and a socket-based multiplayer game-room system so that you can play either on your own or either
friends.

## Version History

### Version 0.0.3
Though this version has still much to be desired, it contains the HTTP server that allows login and registration and client-side web files including the home page, room page, login page, registration page and more. Though these pages are not linked to the game as of yet, one can still run the test-env game separately.

### Version 0.0.2
A completed rudimentary version of the card engine that only supports local play of King of Fish up to four bots and is only active inside of a preloaded game environment. It comes completed with simplistic King of Fish bots. The game runs on the browser in a test HTML file inside of the test-env folder located in the card-engine directory. The current user interface is constructed from basic HTML elements with minimal CSS styling.

### Version 0.0.1
A completed rudimentary version of the card engine that only supports local play with a single bot and is only active inside of a preloaded game environment. It comes completed with a rudimentary form of King of Fish and a simplistic King of Fish bot. The game runs on the browser in a test HTML file inside of the test-env folder located in the card-engine directory. The current user interface is constructed from basic HTML elements with minimal CSS styling.

## Prerequisites

*This section is incomplete until we have completed our requirement gathering.*

## Installation

For the given card engine version 0.0.3, download the repository onto your local drive. Run an HTTP server on the repository. This is vital as the project uses JavaScript modules which only work with HTTP requests instead of a local directory.

For Linux and Windows:
~~~bash
python3 -m http.server PORT_NUMBER
~~~

For Mac:
Follow the instructions on https://discussions.apple.com/docs/DOC-3083.

Go to the port on your browser and locate the file card-engine/test-env/testKingOfFish.html and open it.
This should load the game into your browser.

To run the http server, browse to the user_accounts_database folder and run:
~~~bash
npm run dev
~~~

## Licensing

*This section is incomplete until we have agreed on licensing.*

