import { getAccessToken, setAccessToken, refreshAccessToken } from "./authenticationHandler.js";

//Initialise the getAccessToken.

if(getAccessToken() === null){
  const token = await refreshAccessToken();
  if(token === false){
    console.error("Not logged in.");
  } else {
    console.log(getAccessToken());
  }
}
