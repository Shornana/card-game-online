let accessToken = null;

export function getAccessToken(){
  return accessToken;
}
export function setAccessToken(token){
  accessToken = token;
}
export async function refreshAccessToken(){
  try{
  const token = await fetch('http://localhost:3000/api/auth/refresh', {
    method: "POST",
    credentials: "include"
  });
  setAccessToken(await token.json());
  return true;
  }
  catch(e){
    console.error(e);
  }
  return false;
}
