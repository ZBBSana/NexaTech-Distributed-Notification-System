const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const app = express();
const server = http.createServer(app);
const { publisher, subscriber, connectRedis } = require("./redis");
app.use(express.static("public"));
const wss = new WebSocket.Server({ server });
const users = [];
// Client connection
wss.on("connection", (ws) => {
    console.log("Client connected to Server 2");
    let currentUser = null;
    ws.send(JSON.stringify({
        type: "system",
        message: "Connected to Server 2"
    }));
    // Receive message
    ws.on("message", async (message) => {
        try {
            const data = JSON.parse(message);
            // User Join
            if (data.type === "join") {
                currentUser = {
                    username: data.username,
                    role: data.role,
                    ws: ws
                };
                users.push(currentUser);
                broadcastUsers();
                return;
            }
            // Send notification
            if (data.type === "message") {
                const messageData = {
                    type: "message",
                    username: data.username,
                    role: data.role,
                    message: data.message,
                    time: new Date().toLocaleTimeString()
                };
                await publisher.publish(
                    "notification-channel",
                    JSON.stringify(messageData)
                );
            }
        } catch(error){
            console.log("Message error:", error);
        }
    });
    // Client disconnect
    ws.on("close",()=>{
        if(currentUser){
            const index = users.indexOf(currentUser);
            if(index !== -1){
                users.splice(index,1);
            }
            broadcastUsers();
        }
        console.log("Client disconnected from Server 2");
    });
});
// Receive Redis messages
async function startSubscriber(){
    await subscriber.subscribe(
        "notification-channel",
        (message)=>{
            const data = JSON.parse(message);
            wss.clients.forEach(client=>{
                if(client.readyState === WebSocket.OPEN){
                    client.send(JSON.stringify(data));
                }
            });
        }
    );
}
function broadcastUsers(){
    const userList = users.map(user=>({
        username:user.username,
        role:user.role
    }));
    wss.clients.forEach(client=>{
        if(client.readyState === WebSocket.OPEN){
            client.send(JSON.stringify({
                type:"users",
                users:userList
            }));
        }
    });
}
// Start Redis then Server
async function startServer(){
    await connectRedis();
    await startSubscriber();
    server.listen(3001,()=>{
        console.log("Server 2 running on http://localhost:3001");
    });
}
startServer();