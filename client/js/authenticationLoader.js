import { getAccessToken, setAccessToken, refreshAccessToken } from "./authenticationHandler.js";

//Initialise the getAccessToken.
if(getAccessToken === null){
  const token = refreshAccessToken();
  if(token === null){
    console.error("Not logged in.");
  } else {
    setAccessToken(token);
  }
}

