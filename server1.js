const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const app = express();
const server = http.createServer(app);
const { publisher, subscriber, connectRedis } = require("./redis");
// Serve website
app.use(express.static("public"));
// Create WebSocket server
const wss = new WebSocket.Server({ server });
// Store connected users
const users = [];
// Broadcast user list
function broadcastUsers() {
    const userList = users.map(user => ({
        username: user.username,
        role: user.role
    }));
    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
                type: "users",
                users: userList
            }));
        }
    });
}
// Redis subscriber
async function startSubscriber(){
    await subscriber.subscribe(
        "notification-channel",
        (message)=>{
            const data = JSON.parse(message);
            // Send message to all connected clients
            wss.clients.forEach(client=>{
                if(client.readyState === WebSocket.OPEN){
                    client.send(
                        JSON.stringify(data)
                    );
                }
            });
        }
    );
    console.log("Redis subscriber ready");
}
// When client connects
wss.on("connection", (ws)=>{
    console.log("A client connected");
    let currentUser = null;
    // Welcome message
    ws.send(JSON.stringify({
        type:"system",
        message:"Connected to Server 1"
    }));
    // Receive data from client
    ws.on("message", async(message)=>{
        const data = JSON.parse(
            message.toString()
        );
        // User join
        if(data.type === "join"){
            currentUser = {
                username:data.username,
                role:data.role,
                ws:ws
            };
            users.push(currentUser);
            broadcastUsers();
            console.log(
                data.username + " joined"
            );
            return;
        }
        // Notification message
        if(data.type === "message"){
            const messageData = {
                type:"message",
                username:data.username,
                role:data.role,
                message:data.message,
                time:new Date()
                .toLocaleTimeString()
            };
            // Publish to Redis
            await publisher.publish(
                "notification-channel",
                JSON.stringify(messageData)
            );
        }
    });
    // Client disconnect
    ws.on("close",()=>{
        console.log("Client disconnected");
        if(currentUser){
            const index =
            users.indexOf(currentUser);
            if(index !== -1){
                users.splice(index,1);
            }
            broadcastUsers();
        }
    });
});
// Start Redis + Subscriber
async function startServer(){
    await connectRedis();
    await startSubscriber();
    server.listen(3000,()=>{
        console.log(
            "Server 1 running on http://localhost:3000"
        );
    });
}
startServer();