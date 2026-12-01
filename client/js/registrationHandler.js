const registrationForm = document.getElementById("registration-form");
registrationForm.addEventListener('submit', function(event){
  event.preventDefault();
  sendRegistration();
})

async function sendRegistration(){
  const username = document.getElementById('username').value;
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;

  if(!validatePassword()){
    return false;
  }

  try{
    const response = await fetch('http://localhost:3000/api/auth/register', {
      method: "POST",
      headers: {"Content-Type" : "application/json"},
      body: JSON.stringify({username, email, password})
    });
    console.log(response.json());
    console.log("Successfully registered");
    return true;
  }
  catch (e){
    console.error(e);
    return false;
  }
}

function validatePassword(){
  const password = document.getElementById('password').value;
  const confpassword = document.getElementById('confpassword').value;
  if(password !== confpassword){
    console.error('Passwords must match');
    return false;
  }
  return true;
}
