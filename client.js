let socket;

let username = "";
let role = "";

const servers = [
    "ws://localhost:3000",
    "ws://localhost:3001"
];

let currentServer = 0;

let reconnecting = false;


const login = document.getElementById("login");
const chat = document.getElementById("chat");



// Connect to server
function connectServer() {


    socket = new WebSocket(servers[currentServer]);


    socket.onopen = () => {


        reconnecting = false;


        login.style.display = "none";

        chat.style.display = "block";



        document.getElementById("userInfo").innerHTML =
            username + " (" + role + ")";


        document.getElementById("serverInfo").innerHTML =
            "Connected to Server" + (currentServer + 1);



        // Rejoin server
        socket.send(JSON.stringify({

            type: "join",

            username: username,

            role: role

        }));



        console.log(
            "Connected:",
            servers[currentServer]
        );


    };




    socket.onmessage = (event) => {


        const data = JSON.parse(event.data);



        // Messages

        if(data.type === "message"){


            document.getElementById("messages").innerHTML += `

                <p>

                    <b>${data.username}</b>
                    (${data.role})

                    <br>

                    ${data.message}

                    <br>

                    <small>${data.time}</small>

                </p>

                <hr>

            `;


        }





        // Users list

        if(data.type === "users"){


            const list =
            document.getElementById("users");


            list.innerHTML = "";



            data.users.forEach(user=>{


                list.innerHTML += `

                    <li>
                    🟢 ${user.username}
                    (${user.role})
                    </li>

                `;


            });


        }




        // Server message

        if(data.type === "system"){


            console.log(data.message);


        }


    };





    // Server failure

    socket.onclose = () => {


        console.log(
            "Server disconnected"
        );


        document.getElementById("serverInfo").innerHTML =

            "Server disconnected. Reconnecting...";



        reconnect();


    };



}




// Automatic failover

function reconnect(){


    if(reconnecting)
        return;



    reconnecting = true;



    // Switch server

    currentServer =
    (currentServer + 1) % servers.length;



    document.getElementById("serverInfo").innerHTML =

        "Trying Server" + 
        (currentServer + 1) + "...";



    setTimeout(()=>{


        connectServer();


    },2000);



}






// Connect button

document.getElementById("connectBtn").onclick = ()=>{


    username =
    document.getElementById("username").value;



    role =
    document.getElementById("role").value;



    if(username === ""){


        alert("Enter username");

        return;

    }



    const selectedServer =
    document.getElementById("server").value;



    currentServer =
    selectedServer === "2" ? 1 : 0;



    connectServer();



};






// Send message

document.getElementById("sendBtn").onclick = ()=>{


    const message =
    document.getElementById("messageInput").value;



    if(message === "")
        return;



    if(!socket ||
       socket.readyState !== WebSocket.OPEN){


        alert(
            "Not connected to server"
        );


        return;

    }



    socket.send(JSON.stringify({


        type:"message",

        username:username,

        role:role,

        message:message


    }));



    document.getElementById("messageInput").value = "";



};