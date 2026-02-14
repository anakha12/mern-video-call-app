import { useState, useRef, useEffect } from 'react'
import { io } from 'socket.io-client'
import SimplePeer from 'simple-peer'
import './App.css'



const socket = io("http://localhost:5000");

function App() {

  const myVideoRef = useRef();
  const peerVideoRef = useRef();
  const connectionRef = useRef();

  const [stream, setStream] = useState(null);
  const [userId, setUserId] = useState("");
  const [isCallAccepted, setIsCallAccepted] = useState(false);
  const [incominCallInfo, setincominCallInfo] = useState({});

  useEffect(()=>{
    navigator.mediaDevices.getUserMedia({video: true, audio: true})
    .then((mediaStream) => {
      setStream(mediaStream);
      myVideoRef.current.srcObject = mediaStream;
    }).catch((error)=>console.error("error accessing media file",error))

    socket.on('incomingCall', handleIncomingCall);
   socket.on('callEnded', distroyConnection);


    return () =>{
      socket.off('incomingCall', handleIncomingCall);
      socket.off('callEnded', distroyConnection)
    }
  },[])

  const handleIncomingCall = ({from, signalData}) =>{
    setincominCallInfo({isSomeoneCalling: true, from, signalData})
  }

  const initiateCall =()=>{
    if(userId){
      const peer = new SimplePeer({
        initiator: true,
        trickle:false,
        stream
      });

      peer.on('signal', (signalData) =>{
        socket.emit("initiateCall", { userId, signalData, myId: socket?.id});
      });

      peer.on('stream', (remoteStream) =>{
        peerVideoRef.current.srcObject = remoteStream;
      });

      socket.on('callAccepted', (signal) =>{
        setIsCallAccepted(true);
        peer.signal(signal)
      });

      connectionRef.current = peer;
    }else{
      alert(" enter user id cal initiate a call")
    }
  }

  const answerCall = () =>{
    setIsCallAccepted(true);

    const peer =new SimplePeer({initiator: false, trickle: false, stream: stream});
    peer.on('signal', (data)=>{
      socket.emit('answerCall', { signal:data, to : incominCallInfo.from});
    })

    peer.on('stream', currentStream =>{
      peerVideoRef.current.srcObject = currentStream;
    })

    peer.signal(incominCallInfo.signalData);

    connectionRef.current = peer;
  }

  const endCall =()=>{
    socket.emit('endCall',{to: incominCallInfo.from});
    distroyConnection()
  }

  const distroyConnection = () =>{
    connectionRef.current.destroy();
    window.location.reload();
  }

return (
  <div className="app-container">
    <div className="title">🚀 Video Calling App</div>

    <div className="call-controls">
      <input
        type="text"
        value={userId}
        onChange={(e) => setUserId(e.target.value)}
        placeholder="Enter User ID"
        className="input"
      />
      <button onClick={initiateCall} className="btn bg-blue">
        Call
      </button>
    </div>

    <div style={{ textAlign: "center", marginBottom: "10px" }}>
      My ID: <strong>{socket?.id}</strong>
    </div>

    <div className="video-container">
      <div className="video-box">
        <h4 style={{ textAlign: "center" }}>My Video</h4>
        <video
          ref={myVideoRef}
          autoPlay
          playsInline
          muted
          className="video_player"
        />
      </div>

      {isCallAccepted && (
        <div className="video-box">
          <h4 style={{ textAlign: "center" }}>Peer Video</h4>
          <video
            ref={peerVideoRef}
            autoPlay
            playsInline
            className="video_player"
          />
        </div>
      )}
    </div>

    {isCallAccepted ? (
      <div style={{ textAlign: "center" }}>
        <button className="btn bg-red" onClick={endCall}>
          End Call
        </button>
      </div>
    ) : (
      incominCallInfo?.isSomeoneCalling && (
        <div className="incoming-call">
          <p>
            <strong>{incominCallInfo?.from}</strong> is calling...
          </p>
          <button onClick={answerCall} className="btn bg-green">
            Answer
          </button>
        </div>
      )
    )}
  </div>
);

}

export default App
