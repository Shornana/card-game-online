const usernameForm = document.getElementById('user-form');
usernameForm.addEventListener('submit', function(event){
  event.preventDefault();
  sendUserInformation();
})

async function sendUserInformation(){
  const userFormData = new FormData(usernameForm);
  const username = document.getElementById("username").value;
  const password = document.getElementById("password").value;
  try{
    const response = await fetch('http://localhost:3000/api/auth/login', {
      method: "POST",
      body: { "username" : username, "password" : password}
    });
    console.log(await response.json());
  }
  catch(e){
    console.log(e);
  }
}
