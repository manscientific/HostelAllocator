import Student from "../models/Student.js";
import Room from "../models/Room.js";
import { Allocation } from "../models/Allocation.js";
import Waitlist from "../models/Waitlist.js";


const checkEligibility = (student, room) => {
  if(room.gender !== "any" && room.gender !== student.gender) {
    return { ok: false, reason: "gender not applicable" };
  }
  if(room.departmentTag !== "any" && room.departmentTag !== student.department) {
    return { ok: false, reason: "department doesn't match" };
  }
  return { ok: true };
};

const applyForRoom = async (req, res) => {
  try {
    const { studentId, roomId } = req.body;
let student = await Student.findOne({ studentId });
   
if(!student) {
  return res.status(404).json({ message: "student doesn't exist" });
}

const room = await Room.findOne({ roomId,});
if(!room) {
  return res.status(404).json({ message: "room doesn't exists" });
}
    
    
   


const existingAllocation = await Allocation.findOne({ 
  studentId,
  status: "active"
});
if(existingAllocation) {
  return res.status(400).json({ message: "room already allocated" });
}
    

  const eligible = checkEligibility(student, room);
if(!eligible.ok) {
  return res.status(400).json({ message: eligible.reason });
}
 if(room.occupants.length < room.capacity) {
  await Allocation.create({ studentId, roomId });
  room.occupants.push(studentId);
  if(room.isFull) {
    room.isAvailable = false;
  }
  await room.save();
  return res.status(201).json({ message: "Room allocated successfully" });
}

await Waitlist.findOneAndUpdate(
  // Argument 1 — Filter (kaunsa document?)
  { roomId },
  
  // Argument 2 — Update (kya karna hai?)
  {
    $push: {
      entries: {
        $each: [{ studentId, priorityScore: student.priorityScore, cgpa: student.cgpa, appliedAt: new Date() }],
        $sort: { priorityScore: -1, cgpa: -1 }
      }
    }
  },
  
  // Argument 3 — Options
  { upsert: true }
);

return res.status(200).json({ message: "Room full. Added to waitlist" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const promoteFromWaitlist = async (room) => {
  // Step 1: Room ki waitlist dhundo
  const waitlist = await Waitlist.findOne({ roomId: room.roomId });
  
  // Step 2: Waitlist empty hai?
  if(!waitlist || waitlist.entries.length === 0) return;

  // Step 3: Entries loop karo — pehla eligible student dhundo
  for(let i = 0; i < waitlist.entries.length; i++) {
    const entry = waitlist.entries[i];
    
    // Step 4: Student dhundo
    const student = await Student.findOne({ studentId: entry.studentId });
    if(!student) {
      waitlist.entries.splice(i, 1); // student nahi mila — hatao
      i--;
      continue;
    }

    // Step 5: Already koi room toh nahi mila ise?
    const hasRoom = await Allocation.findOne({ 
      studentId: entry.studentId, 
      status: "active" 
    });
    if(hasRoom) {
      waitlist.entries.splice(i, 1);
      i--;
      continue;
    }

    // Step 6: Eligibility check — gender/department
    const eligible = checkEligibility(student, room);
    if(!eligible.ok) {
      continue; // Skip — agle ko try karo
    }

    // Step 7: Eligible mila! Allocate karo
    await Allocation.create({ studentId: entry.studentId, roomId: room.roomId });
    room.occupants.push(entry.studentId);
    if(room.isFull) room.isAvailable = false;;
    await room.save();

    // Step 8: Waitlist se hatao
    waitlist.entries.splice(i, 1);
    await waitlist.save();
    return;
  }
  
  await waitlist.save();
};
const cancelAllocation = async (req, res) => {
  try {
    const { studentId } = req.body;

    // Step 1: Active allocation dhundo
    const allocation = await Allocation.findOne({ // ← bracket andar
  studentId,
  status: "active"
});
    if(!allocation) {
      return res.status(404).json({ message: "allocation not found" });
    }

    // Step 2: Room dhundo
    const room = await Room.findOne({ roomId: allocation.roomId });

    // Step 3: Allocation cancel karo
    allocation.status = "cancelled";
    await allocation.save();

    // Step 4: Room se student hatao
    room.occupants = room.occupants.filter(id => id !== studentId); 
    room.isAvailable = true;
    await room.save();

    // Step 5: Waitlist se next promote karo
    await promoteFromWaitlist(room);

    return res.status(200).json({ message: "allocation cancelled" });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
};

const swapRooms = async (req, res) => {
  try {
    const { studentId1, studentId2 } = req.body;

    // Step 1: Dono ki allocations dhundo
    const [alloc1, alloc2] = await Promise.all([
      Allocation.findOne({ studentId:studentId1 , status: "active" }),
      Allocation.findOne({ studentId:studentId2, status: "active" })
    ]);

    if(!alloc1) return res.status(404).json({ message: "no room is allocated to this student" });
    if(!alloc2) return res.status(404).json({ message: "no room is allocated to this student" });

    // Step 2: Same room mein hain?
    if(alloc1.roomId === alloc2.roomId) {
      return res.status(400).json({ message: "both are in same rooms" });
    }

    // Step 3: Dono rooms dhundo
    const [room1, room2] = await Promise.all([
      Room.findOne({ roomId: alloc1.roomId }),
      Room.findOne({ roomId: alloc2.roomId })
    ]);

    // Step 4: Dono students dhundo
    const [s1, s2] = await Promise.all([
      Student.findOne({ studentId: studentId1 }),
      Student.findOne({ studentId: studentId2 })
    ]);

    // Step 5: Cross eligibility check
    // s1 → room2 eligible hai?
    // s2 → room1 eligible hai?
    const check1 = checkEligibility(s1, room2);
    const check2 = checkEligibility(s2, room1);

    if(!check1.ok) return res.status(400).json({ message: check1.reason });
    if(!check2.ok) return res.status(400).json({ message: check2.reason });

    // Step 6: Swap karo!
    alloc1.roomId = room2.roomId;
    alloc2.roomId = room1.roomId;

    room1.occupants = room1.occupants.filter(id => id !== studentId1);
    room1.occupants.push(studentId2);

    room2.occupants = room2.occupants.filter(id => id !== studentId2);
    room2.occupants.push(studentId1);

    await Promise.all([
      alloc1.save(), alloc2.save(),
      room1.save(),  room2.save()
    ]);

    return res.status(200).json({ message: "room swapping successfull" });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
};

const getWaitlist = async (req, res) => {
  try {
    const { roomId } = req.params;
    const waitlist = await Waitlist.findOne({ roomId });
    if(!waitlist) {
      return res.status(200).json({ entries: [] });
    }
    return res.status(200).json({ entries: waitlist.entries });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
};

const getRoomOccupants = async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await Room.findOne({ roomId });
    if(!room) {
      return res.status(404).json({ message: "invalid room" });
    }
    return res.status(200).json({ occupants: room.occupants });
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
};

export {
  addRoom,
  applyForRoom,
  cancelAllocation,
  swapRooms,
  getWaitlist,
  getRoomOccupants
};