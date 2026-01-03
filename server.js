import express from 'express'
import mysql from 'mysql'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import path from 'path'
import mongoose from 'mongoose';
import { exec } from 'child_process';


mongoose.connect('mongodb://0.0.0.0:27017/empmern', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const db = mongoose.connection;

db.on('error', console.error.bind(console, 'MongoDB connection error:'));
db.once('open', () => {
  console.log('Connected to MongoDB');
});

const employeeSchema = new mongoose.Schema({
    name: String,
    email: String,
    password: String,
    address: String,
    salary: Number,
    image: String,
    phone: String,
    department: String,
    position: String,
    joinDate: String,
    id: Number
  });

  
const userSchema = new mongoose.Schema({
    name: String,
    email: String,
    password: String
  });

const Employee = mongoose.model('employee', employeeSchema);
const User = mongoose.model('user', userSchema);

// Attendance Schema
const attendanceSchema = new mongoose.Schema({
  employeeId: Number,
  employeeName: String,
  date: String,
  checkIn: String,
  checkOut: String,
  status: String, // Present, Absent, Half-day, Leave
  totalHours: Number
});

const Attendance = mongoose.model('attendance', attendanceSchema);

// Time Off Schema
const timeOffSchema = new mongoose.Schema({
  employeeId: Number,
  employeeName: String,
  startDate: String,
  endDate: String,
  type: String, // Paid time Off, Sick time off
  status: String, // Pending, Approved, Rejected
  days: Number,
  reason: String,
  createdAt: String
});

const TimeOff = mongoose.model('timeoff', timeOffSchema);

const app = express();
app.use(cors(
    {
        origin: ["http://localhost:5173"],
        methods: ["POST", "GET", "PUT", "DELETE"],
        credentials: true
    }
));
app.use(cookieParser());
app.use(express.json());
app.use(express.static('E:/employeesys/frontend/public'));


exec('python generate_graph.py', (error, stdout, stderr) => {
  console.log("Script executed")
  if (error) {
    console.error(`Error: ${error.message}`);
    return;
  }
  if (stderr) {
    console.error(`stderr: ${stderr}`);
    return;
  }
  console.log(`stdout: ${stdout}`);
});

app.get('/get_image', (req, res) => {
  // Replace 'path_to_your_image_folder' with the actual path to the folder where the image file is saved
  path = 'E:/employeesys/server/image/graph.png'
  return send_file(path)
}); 

const con = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "root",
    database: "signup"
})

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'E:/employeesys/frontend/public/images')
    },
    filename: (req, file, cb) => {
        cb(null, file.fieldname + "_" + Date.now() + path.extname(file.originalname));
    }
})

const upload = multer({
    storage: storage
})

con.connect(function(err) {
    if(err) {
        console.log("Error in Connection");
    } else {
        console.log("Connected");
    }
})

/*
app.get('/getEmployee', (req, res) => {
    const sql = "SELECT * FROM employee";
    con.query(sql, (err, result) => {
        if(err) return res.json({Error: "Get employee error in sql"});
        return res.json({Status: "Success", Result: result})
    })
})
*/

app.get('/getEmployee', async (req, res) => {
    const collection = db.collection('employee');
    try {
      const results = await collection.find().toArray();
      res.json({ Status: 'Success', Result: results });
    } catch (err) {
      res.json({ Error: 'Get employee error in MongoDB' });
    }
  });


/*
app.get('/get/:id', (req, res) => {
    const id = req.params.id;
    con.query(sql, [id], (err, result) => {
        if(err) return res.json({Error: "Get employee error in sql"});
        return res.json({Status: "Success", Result: result})
    })
})
*/

app.get('/employeedetail/:id', async (req, res) => {
    const collection = db.collection('employee');
    try {
        const identity = parseInt(req.params.id, 10); // Assuming base 10
      const employee1 = await collection.find({id: identity}).toArray(); // Assuming 'id' is a field in your database
      if (!employee1) {
        res.status(404).json({ Error: 'Employee not found' });
        return;
      }
      console.log(employee1)
      res.json({ Status: 'Success', Result: employee1 });
    } catch (err) {
      res.json({ Error: 'Get employee error in MongoDB' });
    }
  });
  
  

// app.put('/update/:id', (req, res) => {
//     const id = req.params.id;
//     const sql = "UPDATE employee set salary = ? WHERE id = ?";
//     con.query(sql, [req.body.salary, id], (err, result) => {
//         if(err) return res.json({Error: "update employee error in sql"});
//         return res.json({Status: "Success"})
//     })
// })

app.put('/update/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const updateQuery = {
      $set: {
        salary: req.body.salary,
        name: req.body.name,
        email: req.body.email,
        address: req.body.address,
        image: req.body.filename

      },
    };
    //console.log(id)
    console.log(req.body.image)
    db.collection('employee').updateOne({ id: id }, updateQuery, (err, result) => {
      if (err) return res.json({ Error: 'update employee error in mongodb' });
      return res.json({ Status: 'Success' });
    });
  });

// app.delete('/delete/:id', (req, res) => {
//     const id = req.params.id;
//     const sql = "Delete FROM employee WHERE id = ?";
//     con.query(sql, [id], (err, result) => {
//         if(err) return res.json({Error: "delete employee error in sql"});
//         return res.json({Status: "Success"})
//     })
// })

app.delete('/delete/:id', (req, res) => {
    const id = parseInt(req.params.id, 10);
    const deleteQuery = { id: id };
    db.collection('employee').deleteOne(deleteQuery, (err, result) => {
      if (err) return res.json({ Error: 'delete employee error in mongodb' });
      return res.json({ Status: 'Success' });
    });
  });

const verifyUser = (req, res, next) => {
    const token = req.cookies.token;
    if(!token) {
        return res.json({Error: "You are no Authenticated"});
    } else {
        jwt.verify(token, "jwt-secret-key", (err, decoded) => {
            if(err) return res.json({Error: "Token wrong"});
            req.role = decoded.role;
            req.id = decoded.id;
            next();
        } )
    }
}

app.get('/dashboard',verifyUser, (req, res) => {
    return res.json({Status: "Success", role: req.role, id: req.id || null})
})

// app.get('/adminCount', (req, res) => {
//     const sql = "Select count(id) as admin from user";
//     con.query(sql, (err, result) => {
//         if(err) return res.json({Error: "Error in runnig query"});
//         return res.json(result);
//     })
// })

app.get('/adminCount', async (req, res) => {
    const collection = db.collection('user');
    try {
      const adminCount = await collection.countDocuments();
      //console.log('Admin Count:', adminCount);
      res.json({ adminCount });
    } catch (err) {
      res.json({ Error: 'Error in running query' });
    }
  });


// app.get('/employeeCount', (req, res) => {
//     const sql = "Select count(id) as employee from employee";
//     con.query(sql, (err, result) => {
//         if(err) return res.json({Error: "Error in runnig query"});
//         return res.json(result);
//     })
// })

app.get('/employeeCount', async (req, res) => {
    const collection = db.collection('employee');
    try {
      const employeeCount = await collection.countDocuments();
      //console.log('Employee Count:', employeeCount);
      res.json({ employeeCount });
    } catch (err) {
      res.json({ Error: 'Error in running query' });
    }
  });

// app.get('/salary', (req, res) => {
//     const sql = "Select sum(salary) as sumOfSalary from employee";
//     con.query(sql, (err, result) => {
//         if(err) return res.json({Error: "Error in runnig query"});
//         return res.json(result);
//     })
// })

app.get('/salary', async (req, res) => {
    const aggregateQuery = [
      { $group: { _id: null, sumOfSalary: { $sum: '$salary' } } },
    ];
    
    try {
      const result = await db.collection('employee').aggregate(aggregateQuery).toArray();
      console.log(result);
      res.json({ result });
    } catch (err) {
      res.status(500).json({ error: 'Error retrieving salary data' });
    }
  });
  


// app.post('/login', (req, res) => {
//     const sql = "SELECT * FROM user Where email = ? AND  password = ?";
//     con.query(sql, [req.body.email, req.body.password], (err, result) => {
//         if(err) return res.json({Status: "Error", Error: "Error in running query"});
//         if(result.length > 0) {
//             const id = result[0].id;
//             const token = jwt.sign({role: "admin"}, "jwt-secret-key", {expiresIn: '1d'});
//             res.cookie('token', token);
//             return res.json({Status: "Success"})
//         } else {
//             return res.json({Status: "Error", Error: "Wrong Email or Password"});
//         }
//     })
// })

app.post('/login', async (req, res) => {
    const email = req.body.email.toString();
    const password = req.body.password.toString();
    console.log(email)
    console.log(password)
  
    const user = await db.collection('user').findOne({ email : email });
   // console.log(user.email)
    //console.log(user.password)
  
    if (!user) {
      return res.json({ Status: 'Error', Error: 'Wrong Email' });
    }
    //password = user.password
  
    if (password !== user.password) {
        return res.json({ Status: 'Error', Error: 'Wrong Password' });
      }
      
  
    const token = jwt.sign({ role: 'admin' }, 'jwt-secret-key', { expiresIn: '1d' });
    res.cookie('token', token);
    return res.json({ Status: 'Success' });
  });

// app.post('/employeelogin', (req, res) => {
//     const sql = "SELECT * FROM employee Where email = ?";
//     con.query(sql, [req.body.email], (err, result) => {
//         if(err) return res.json({Status: "Error", Error: "Error in runnig query"});
//         if(result.length > 0) {
//             bcrypt.compare(req.body.password.toString(), result[0].password, (err, response)=> {
//                 if(err) return res.json({Error: "password error"});
//                 if(response) {
//                     const token = jwt.sign({role: "employee", id: result[0].id}, "jwt-secret-key", {expiresIn: '1d'});
//                     res.cookie('token', token);
//                     return res.json({Status: "Success", id: result[0].id})
//                 } else {
//                     return res.json({Status: "Error", Error: "Wrong Email or Password"});
//                 }
                
//             })
            
//         } else {
//             return res.json({Status: "Error", Error: "Wrong Email or Password"});
//         }
//     })
// })

app.post('/employeelogin', async (req, res) => {
    const email = req.body.email.toString();
    const password = req.body.password.toString();
    console.log(email)
    console.log(password)
  
    const user = await db.collection('employee').findOne({ email : email });
    //console.log(user.email)
    //console.log(user.password)
  
    if (!user) {
      return res.json({ Status: 'Error', Error: 'Wrong Email' });
    }
    //password = user.password
  
    if (password !== user.password) {
        return res.json({ Status: 'Error', Error: 'Wrong Password' });
      }
  
    const token = jwt.sign({ role: 'employee', id: user.id }, 'jwt-secret-key', { expiresIn: '1d' });
    res.cookie('token', token);
    return res.json({ Status: 'Success',id: user.id });
  });


app.get('/logout', (req, res) => {
    res.clearCookie('token');
    return res.json({Status: "Success"});
})

// app.post('/create',upload.single('image'), (req, res) => {
//     const sql = "INSERT INTO employee (`name`,`email`,`password`, `address`, `salary`,`image`) VALUES (?)";
//     bcrypt.hash(req.body.password.toString(), 10, (err, hash) => {
//         if(err) return res.json({Error: "Error in hashing password"});
//         const values = [
//             req.body.name,
//             req.body.email,
//             hash,
//             req.body.address,
//             req.body.salary,
//             req.file.filename
//         ]
//         con.query(sql, [values], (err, result) => {
//             if(err) return res.json({Error: err}, console.log(err));
//             return res.json({Status: "Success"});
//         })
//     } )
// })

app.post('/create', upload.single('image'), async (req, res) => {
    const name = req.body.name;
    const email = req.body.email;
    const password = req.body.password;
    const address = req.body.address || '';
    const salary = parseInt(req.body.salary) || 0;
    const image = req.file ? req.file.filename : '';
    const id = parseInt(req.body.id);
    const phone = req.body.phone || '';
    const department = req.body.department || '';
    const position = req.body.position || '';
    const joinDate = req.body.joinDate || '';
  
    // Hash the password.
    const hash = await bcrypt.hash(password, 10);
  
    // Create the employee document.
    const employee = {
      name,
      email,
      password,
      address,
      salary,
      image,
      id,
      phone,
      department,
      position,
      joinDate
    };
  
    // Save the employee document to the database.
    await db.collection('employee').insertOne(employee);
  
    // Return a success response.
    return res.json({ Status: 'Success' });
  });

// Attendance Endpoints

// Check-in endpoint
app.post('/attendance/checkin', verifyUser, async (req, res) => {
  try {
    let employeeId = req.id;
    
    // If admin is checking in for an employee, use body parameter
    if (req.role === 'admin' && req.body.employeeId) {
      employeeId = req.body.employeeId;
    }
    
    if (!employeeId) {
      return res.json({ Status: 'Error', Error: 'Employee ID required' });
    }
    const today = new Date().toISOString().split('T')[0];
    const checkInTime = new Date().toLocaleTimeString('en-US', { hour12: false });
    
    // Check if already checked in today
    const existing = await db.collection('attendance').findOne({
      employeeId: parseInt(employeeId),
      date: today
    });

    if (existing && existing.checkIn) {
      return res.json({ Status: 'Error', Error: 'Already checked in today' });
    }

    // Get employee name
    const employee = await db.collection('employee').findOne({ id: parseInt(employeeId) });
    const employeeName = employee ? employee.name : 'Unknown';

    const attendance = {
      employeeId: parseInt(employeeId),
      employeeName: employeeName,
      date: today,
      checkIn: checkInTime,
      checkOut: null,
      status: 'Present',
      totalHours: 0
    };

    if (existing) {
      await db.collection('attendance').updateOne(
        { employeeId: parseInt(employeeId), date: today },
        { $set: { checkIn: checkInTime, status: 'Present' } }
      );
    } else {
      await db.collection('attendance').insertOne(attendance);
    }

    return res.json({ Status: 'Success', message: 'Checked in successfully' });
  } catch (err) {
    return res.json({ Status: 'Error', Error: err.message });
  }
});

// Check-out endpoint
app.post('/attendance/checkout', verifyUser, async (req, res) => {
  try {
    let employeeId = req.id;
    
    // If admin is checking out for an employee, use body parameter
    if (req.role === 'admin' && req.body.employeeId) {
      employeeId = req.body.employeeId;
    }
    
    if (!employeeId) {
      return res.json({ Status: 'Error', Error: 'Employee ID required' });
    }
    const today = new Date().toISOString().split('T')[0];
    const checkOutTime = new Date().toLocaleTimeString('en-US', { hour12: false });

    const attendance = await db.collection('attendance').findOne({
      employeeId: parseInt(employeeId),
      date: today
    });

    if (!attendance || !attendance.checkIn) {
      return res.json({ Status: 'Error', Error: 'Please check in first' });
    }

    if (attendance.checkOut) {
      return res.json({ Status: 'Error', Error: 'Already checked out today' });
    }

    // Calculate total hours
    const checkIn = new Date(`${today}T${attendance.checkIn}`);
    const checkOut = new Date(`${today}T${checkOutTime}`);
    const totalHours = (checkOut - checkIn) / (1000 * 60 * 60);

    await db.collection('attendance').updateOne(
      { employeeId: parseInt(employeeId), date: today },
      { $set: { checkOut: checkOutTime, totalHours: totalHours.toFixed(2) } }
    );

    return res.json({ Status: 'Success', message: 'Checked out successfully', totalHours: totalHours.toFixed(2) });
  } catch (err) {
    return res.json({ Status: 'Error', Error: err.message });
  }
});

// Get attendance records
app.get('/attendance', verifyUser, async (req, res) => {
  try {
    const { view = 'daily', startDate, endDate } = req.query;
    let query = {};

    // Role-based filtering
    if (req.role === 'employee') {
      query.employeeId = parseInt(req.id);
    }
    // Admin can see all, so no filter needed

    if (view === 'weekly' && startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    } else if (view === 'daily') {
      const today = new Date().toISOString().split('T')[0];
      query.date = today;
    }

    const attendanceRecords = await db.collection('attendance').find(query).sort({ date: -1, employeeId: 1 }).toArray();
    
    return res.json({ Status: 'Success', Result: attendanceRecords });
  } catch (err) {
    return res.json({ Status: 'Error', Error: err.message });
  }
});

// Update attendance status (Admin only)
app.put('/attendance/status', verifyUser, async (req, res) => {
  try {
    if (req.role !== 'admin') {
      return res.json({ Status: 'Error', Error: 'Unauthorized' });
    }

    const { status, date, employeeId } = req.body;

    if (!['Present', 'Absent', 'Half-day', 'Leave'].includes(status)) {
      return res.json({ Status: 'Error', Error: 'Invalid status' });
    }

    const updateData = { status: status };
    
    // If marking as absent/leave, clear check-in/check-out
    if (status === 'Absent' || status === 'Leave') {
      updateData.checkIn = null;
      updateData.checkOut = null;
      updateData.totalHours = 0;
    }

    await db.collection('attendance').updateOne(
      { employeeId: parseInt(employeeId), date: date },
      { $set: updateData },
      { upsert: true }
    );

    return res.json({ Status: 'Success', message: 'Status updated successfully' });
  } catch (err) {
    return res.json({ Status: 'Error', Error: err.message });
  }
});

// Create or update attendance record (Admin only)
app.post('/attendance/update', verifyUser, async (req, res) => {
  try {
    if (req.role !== 'admin') {
      return res.json({ Status: 'Error', Error: 'Unauthorized' });
    }

    const { employeeId, date, status, checkIn, checkOut } = req.body;

    if (!['Present', 'Absent', 'Half-day', 'Leave'].includes(status)) {
      return res.json({ Status: 'Error', Error: 'Invalid status' });
    }

    const employee = await db.collection('employee').findOne({ id: parseInt(employeeId) });
    const employeeName = employee ? employee.name : 'Unknown';

    let totalHours = 0;
    if (checkIn && checkOut) {
      const checkInTime = new Date(`${date}T${checkIn}`);
      const checkOutTime = new Date(`${date}T${checkOut}`);
      totalHours = (checkOutTime - checkInTime) / (1000 * 60 * 60);
    }

    const attendance = {
      employeeId: parseInt(employeeId),
      employeeName: employeeName,
      date: date,
      checkIn: checkIn || null,
      checkOut: checkOut || null,
      status: status,
      totalHours: totalHours.toFixed(2)
    };

    await db.collection('attendance').updateOne(
      { employeeId: parseInt(employeeId), date: date },
      { $set: attendance },
      { upsert: true }
    );

    return res.json({ Status: 'Success', message: 'Attendance updated successfully' });
  } catch (err) {
    return res.json({ Status: 'Error', Error: err.message });
  }
});

// Time Off Endpoints

// Get all time-off requests
app.get('/timeoff', verifyUser, async (req, res) => {
  try {
    let query = {};

    // Role-based filtering
    if (req.role === 'employee') {
      query.employeeId = parseInt(req.id);
    }
    // Admin can see all, so no filter needed

    const timeOffRecords = await db.collection('timeoff').find(query).sort({ createdAt: -1 }).toArray();
    
    return res.json({ Status: 'Success', Result: timeOffRecords });
  } catch (err) {
    return res.json({ Status: 'Error', Error: err.message });
  }
});

// Get time-off allocation (available days)
app.get('/timeoff/allocation', verifyUser, async (req, res) => {
  try {
    const employeeId = req.role === 'employee' ? parseInt(req.id) : null;
    
    // Default allocation
    const defaultAllocation = {
      paidTimeOff: 24,
      sickTimeOff: 7
    };

    if (employeeId) {
      // Get used days for this employee
      const usedPaid = await db.collection('timeoff').countDocuments({
        employeeId: employeeId,
        type: 'Paid time Off',
        status: 'Approved'
      });
      
      const usedSick = await db.collection('timeoff').countDocuments({
        employeeId: employeeId,
        type: 'Sick time off',
        status: 'Approved'
      });

      // Calculate total days used
      const paidRecords = await db.collection('timeoff').find({
        employeeId: employeeId,
        type: 'Paid time Off',
        status: 'Approved'
      }).toArray();
      
      const sickRecords = await db.collection('timeoff').find({
        employeeId: employeeId,
        type: 'Sick time off',
        status: 'Approved'
      }).toArray();

      let totalPaidDays = 0;
      let totalSickDays = 0;

      paidRecords.forEach(record => {
        if (record.days) {
          totalPaidDays += parseInt(record.days);
        } else if (record.startDate && record.endDate) {
          // Calculate days if not stored
          const start = new Date(record.startDate);
          const end = new Date(record.endDate);
          const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
          totalPaidDays += days;
        }
      });

      sickRecords.forEach(record => {
        if (record.days) {
          totalSickDays += parseInt(record.days);
        } else if (record.startDate && record.endDate) {
          // Calculate days if not stored
          const start = new Date(record.startDate);
          const end = new Date(record.endDate);
          const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
          totalSickDays += days;
        }
      });

      return res.json({
        Status: 'Success',
        Result: {
          paidTimeOff: {
            total: defaultAllocation.paidTimeOff,
            used: totalPaidDays,
            available: Math.max(0, defaultAllocation.paidTimeOff - totalPaidDays)
          },
          sickTimeOff: {
            total: defaultAllocation.sickTimeOff,
            used: totalSickDays,
            available: Math.max(0, defaultAllocation.sickTimeOff - totalSickDays)
          }
        }
      });
    } else {
      // Admin view - return default allocation
      return res.json({
        Status: 'Success',
        Result: {
          paidTimeOff: {
            total: defaultAllocation.paidTimeOff,
            used: 0,
            available: defaultAllocation.paidTimeOff
          },
          sickTimeOff: {
            total: defaultAllocation.sickTimeOff,
            used: 0,
            available: defaultAllocation.sickTimeOff
          }
        }
      });
    }
  } catch (err) {
    return res.json({ Status: 'Error', Error: err.message });
  }
});

// Create time-off request
app.post('/timeoff/create', verifyUser, async (req, res) => {
  try {
    const { employeeId, startDate, endDate, type, reason } = req.body;
    
    let finalEmployeeId = parseInt(employeeId);
    
    // If employee is creating, use their ID
    if (req.role === 'employee' && !employeeId) {
      finalEmployeeId = parseInt(req.id);
    }

    if (!finalEmployeeId || !startDate || !endDate || !type) {
      return res.json({ Status: 'Error', Error: 'Missing required fields' });
    }

    // Get employee name
    const employee = await db.collection('employee').findOne({ id: finalEmployeeId });
    const employeeName = employee ? employee.name : 'Unknown';

    // Calculate days
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;

    const timeOffRequest = {
      employeeId: finalEmployeeId,
      employeeName: employeeName,
      startDate: startDate,
      endDate: endDate,
      type: type,
      status: req.role === 'admin' ? 'Approved' : 'Pending',
      days: days,
      reason: reason || '',
      createdAt: new Date().toISOString()
    };

    await db.collection('timeoff').insertOne(timeOffRequest);

    return res.json({ Status: 'Success', message: 'Time-off request created successfully' });
  } catch (err) {
    return res.json({ Status: 'Error', Error: err.message });
  }
});

// Update time-off status
app.put('/timeoff/status/:id', verifyUser, async (req, res) => {
  try {
    if (req.role !== 'admin') {
      return res.json({ Status: 'Error', Error: 'Unauthorized' });
    }

    const { status } = req.body;
    const requestId = req.params.id;

    if (!['Pending', 'Approved', 'Rejected'].includes(status)) {
      return res.json({ Status: 'Error', Error: 'Invalid status' });
    }

    // Use mongoose ObjectId
    const ObjectId = mongoose.Types.ObjectId;
    await db.collection('timeoff').updateOne(
      { _id: new ObjectId(requestId) },
      { $set: { status: status } }
    );

    return res.json({ Status: 'Success', message: 'Status updated successfully' });
  } catch (err) {
    return res.json({ Status: 'Error', Error: err.message });
  }
});

// Delete time-off request
app.delete('/timeoff/:id', verifyUser, async (req, res) => {
  try {
    const requestId = req.params.id;
    const ObjectId = mongoose.Types.ObjectId;
    const query = { _id: new ObjectId(requestId) };

    // Employees can only delete their own requests
    if (req.role === 'employee') {
      query.employeeId = parseInt(req.id);
    }
    
    const result = await db.collection('timeoff').deleteOne(query);

    if (result.deletedCount === 0) {
      return res.json({ Status: 'Error', Error: 'Request not found or unauthorized' });
    }

    return res.json({ Status: 'Success', message: 'Time-off request deleted successfully' });
  } catch (err) {
    return res.json({ Status: 'Error', Error: err.message });
  }
});

app.listen(8081, ()=> {
    console.log("Running");
})