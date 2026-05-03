import Room from "../models/Room.js";

const addRoom = async (req, res) => {
 try {const {roomId, type, capacity, departmentTag, gender}=req.body;
 let room = await Room.findOne({ roomId }); 
 if(room){
  return res.status(400).json({ 
    message: "Room already exists" 
  });
}
 room = await Room.create({roomId, type, capacity, departmentTag, gender});
 
 return res.status(201).json({ 
  message: "Room created successfully",
  room: room  // naya bana hua room bhi bhejo
});
 

}
 catch (err) {
    // ❌ Kuch galat hua
    res.status(500).json({ error: err.message });
  }
}

export { addRoom };