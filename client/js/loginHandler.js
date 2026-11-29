const usernameForm = document.getElementById('user-form');
usernameForm.addEventListener('submit', function(event){
  event.preventDefault();
  sendUserInformation();
})

async function sendUserInformation(){
  const userFormData = new FormData(usernameForm);
  try{
    const response = await fetch('localhost:3000/', {
      method: "POST",
      body: userFormData;
    });
    console.log(await response.json());
  }
  catch(e){
    console.error(e);
  }
}
