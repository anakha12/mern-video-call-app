const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server} = require("socket.io");
const { Socket } = require("dgram");

const app = express()
const server = http.createServer(app)

app.use(cors())
const io = new Server(server,{
    cors:{
        origin:"*",
        methods:['GET', 'POST'],
    },
})

io.on('connection', (socket) =>{
    console.log(`my socket id : ${socket.id}`);

    socket.on('initiateCall',({userId, signalData, myId}) =>{
        io.to(userId).emit('incomingCall', { signalData, from :myId})
    })

    socket.on('answerCall', (data)=>{
        io.to(data.to).emit('callAccepted', data.signal)
    })

    socket.on('endCall',({to})=>{
        io.to(to).emit('callEnded')
    })

    socket.on('disconnect', ()=>{
        console.log("user disconnected", socket.id)
    })
})


server.listen(5000, ()=>{
    console.log('server is running port 5000')
})