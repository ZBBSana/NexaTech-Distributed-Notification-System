const { createClient } = require("redis");


const publisher = createClient();

const subscriber = createClient();


publisher.on("error", (err)=>{
    console.log("Redis Publisher Error:", err);
});


subscriber.on("error",(err)=>{
    console.log("Redis Subscriber Error:",err);
});



async function connectRedis(){

    await publisher.connect();

    await subscriber.connect();

    console.log("Redis connected");

}



module.exports = {
    publisher,
    subscriber,
    connectRedis
};