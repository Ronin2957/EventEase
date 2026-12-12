require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Category = require('./models/Category');
const Event = require('./models/Event');
const Registration = require('./models/Registration');
const Notification = require('./models/Notification');
const { ensureDefaultCategories } = require('./utils/seedDefaults');

const addDays = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d;
};

const seedDatabase = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Event.deleteMany({}),
      Registration.deleteMany({}),
      Notification.deleteMany({}),
    ]);

    await Promise.all([
      User.syncIndexes(),
      Category.syncIndexes(),
      Event.syncIndexes(),
      Registration.syncIndexes(),
      Notification.syncIndexes(),
    ]);

    await ensureDefaultCategories();
    const categories = await Category.find();
    const catMap = {};
    categories.forEach((c) => {
      catMap[c.name] = c._id;
    });

    const users = await User.create([
      {
        name: 'Admin',
        email: 'admin@gmail.com',
        password: 'admin123',
        role: 'admin',
        department: 'Student Affairs',
        collegeId: 'ADM-001',
        phone: '+91 98765 00001',
      },
      {
        name: 'Omkar',
        email: 'omkar@gmail.com',
        password: 'omkar123',
        role: 'organizer',
        department: 'Computer Science',
        collegeId: 'ORG-101',
        phone: '+91 98765 00002',
      },
      {
        name: 'Priya Nair',
        email: 'cultural.org@gmail.com',
        password: 'password123',
        role: 'organizer',
        department: 'Fine Arts & Humanities',
        collegeId: 'ORG-102',
        phone: '+91 98765 00003',
      },
      {
        name: 'Ronit',
        email: 'ronit@gmail.com',
        password: 'ronit123',
        role: 'student',
        department: 'Computer Science',
        collegeId: 'STU-2026-014',
        phone: '+91 98765 00004',
      },
      {
        name: 'Ananya Gupta',
        email: 'ananya@gmail.com',
        password: 'password123',
        role: 'student',
        department: 'Electronics & Communication',
        collegeId: 'STU-2026-029',
        phone: '+91 98765 00005',
      },
    ]);

    const [admin, techOrg, culturalOrg, student1, student2] = users;

    const events = await Event.create([
      {
        title: 'HackCampus 2026: 24-Hour AI & Web Hackathon',
        description:
          'Collaborate in teams of 2-4 to build innovative solutions for campus life, sustainability, and EdTech. Mentorship from industry engineers, exciting prizes, and internship fast-tracks included.',
        category: catMap['Technical'],
        organizer: techOrg._id,
        date: addDays(5),
        time: '09:00 AM',
        venue: 'Main Innovation Auditorium, Block A',
        capacity: 120,
        registeredCount: 2,
        tags: ['hackathon', 'ai', 'coding', 'team'],
        approvalStatus: 'approved',
        eventStatus: 'upcoming',
      },
      {
        title: 'Full-Stack React & Node.js Bootcamp',
        description:
          'A practical hands-on workshop covering REST APIs, MongoDB schema design, JWT authentication, and modern React state patterns. Bring your laptop with Node.js installed.',
        category: catMap['Workshops'],
        organizer: techOrg._id,
        date: addDays(8),
        time: '02:00 PM',
        venue: 'Computer Lab 302, CS Department',
        capacity: 60,
        registeredCount: 1,
        tags: ['react', 'nodejs', 'mongodb', 'hands-on'],
        approvalStatus: 'approved',
        eventStatus: 'upcoming',
      },
      {
        title: 'Rhythm & Roots: Annual Cultural Night',
        description:
          'An unforgettable evening celebrating classical and contemporary dance, live indie bands, street theatre, and campus talent showcases under the open sky.',
        category: catMap['Cultural'],
        organizer: culturalOrg._id,
        date: addDays(12),
        time: '06:00 PM',
        venue: 'Open Air Amphitheatre',
        capacity: 350,
        registeredCount: 1,
        tags: ['music', 'dance', 'fest', 'cultural'],
        approvalStatus: 'approved',
        eventStatus: 'upcoming',
      },
      {
        title: 'Inter-Department Futsal Championship',
        description:
          '5-a-side fast-paced knockout football tournament across all engineering and arts departments. Squad lists and college ID verification at the ground 30 minutes prior.',
        category: catMap['Sports'],
        organizer: techOrg._id,
        date: addDays(15),
        time: '04:00 PM',
        venue: 'University Sports Complex Turf',
        capacity: 80,
        registeredCount: 0,
        tags: ['futsal', 'sports', 'tournament'],
        approvalStatus: 'approved',
        eventStatus: 'upcoming',
      },
      {
        title: 'Careers in Cloud & Distributed Systems',
        description:
          'Keynote seminar and Q&A with senior cloud architects covering real-world system design, scalability trade-offs, and preparing for technical interviews.',
        category: catMap['Educational'],
        organizer: techOrg._id,
        date: addDays(3),
        time: '11:00 AM',
        venue: 'Seminar Hall B-104',
        capacity: 150,
        registeredCount: 0,
        tags: ['career', 'cloud', 'seminar'],
        approvalStatus: 'approved',
        eventStatus: 'upcoming',
      },
      {
        title: 'Campus Stand-Up Comedy & Acoustic Jam',
        description:
          'Unwind after mid-sems with student stand-up comics, acoustic performers, and refreshments at the Student Activity Center.',
        category: catMap['Entertainment'],
        organizer: culturalOrg._id,
        date: addDays(10),
        time: '07:00 PM',
        venue: 'Student Activity Center Lounge',
        capacity: 180,
        registeredCount: 0,
        tags: ['comedy', 'music', 'social'],
        approvalStatus: 'approved',
        eventStatus: 'upcoming',
      },
      {
        title: 'Drone & Autonomous Robotics Expo',
        description:
          'Live flight demonstrations, autonomous rover trials, and hardware project showcases by the Robotics Club. Pending admin venue safety clearance.',
        category: catMap['Technical'],
        organizer: techOrg._id,
        date: addDays(20),
        time: '10:30 AM',
        venue: 'Central Quadrangle Lawn',
        capacity: 200,
        registeredCount: 0,
        tags: ['robotics', 'drones', 'hardware'],
        approvalStatus: 'pending',
        eventStatus: 'upcoming',
      },
      {
        title: 'UI/UX Design Systems with Figma',
        description:
          'Learn component tokens, responsive auto-layout, and accessible typography from campus design leads.',
        category: catMap['Workshops'],
        organizer: culturalOrg._id,
        date: addDays(18),
        time: '03:00 PM',
        venue: 'Design Studio 201',
        capacity: 45,
        registeredCount: 0,
        tags: ['uiux', 'figma', 'design'],
        approvalStatus: 'pending',
        eventStatus: 'upcoming',
      },
      {
        title: 'Midnight LAN Gaming Carnival',
        description:
          'Competitive Valorant and FIFA brackets held late night in the student commons.',
        category: catMap['Entertainment'],
        organizer: techOrg._id,
        date: addDays(25),
        time: '09:00 PM',
        venue: 'Auditorium Annex',
        capacity: 100,
        registeredCount: 0,
        tags: ['gaming', 'esports'],
        approvalStatus: 'rejected',
        rejectionReason: 'Events after 10:00 PM require special hostel warden permission. Please reschedule to an afternoon slot.',
        eventStatus: 'cancelled',
      },
    ]);

    const [hackEvent, workshopEvent, culturalEvent, , , , pendingEvent1, , rejectedEvent] = events;

    await Registration.create([
      {
        event: hackEvent._id,
        student: student1._id,
        status: 'registered',
        ticketCode: 'EVT-HACK-1001',
        notes: 'Team ByteBuilders',
      },
      {
        event: hackEvent._id,
        student: student2._id,
        status: 'registered',
        ticketCode: 'EVT-HACK-1002',
        notes: 'Looking for frontend teammate',
      },
      {
        event: workshopEvent._id,
        student: student1._id,
        status: 'registered',
        ticketCode: 'EVT-WORK-1003',
      },
      {
        event: culturalEvent._id,
        student: student2._id,
        status: 'registered',
        ticketCode: 'EVT-CULT-1004',
      },
    ]);

    await Notification.create([
      {
        user: student1._id,
        title: 'Registration Confirmed',
        message: `You are registered for "${hackEvent.title}". Ticket code: EVT-HACK-1001.`,
        type: 'success',
        relatedEvent: hackEvent._id,
      },
      {
        user: student1._id,
        title: 'Registration Confirmed',
        message: `You are registered for "${workshopEvent.title}". Ticket code: EVT-WORK-1003.`,
        type: 'success',
        relatedEvent: workshopEvent._id,
      },
      {
        user: techOrg._id,
        title: 'Event Approved',
        message: `Your event "${hackEvent.title}" has been approved by Admin and is now live for students.`,
        type: 'success',
        relatedEvent: hackEvent._id,
      },
      {
        user: techOrg._id,
        title: 'Event Rejected',
        message: `Your event "${rejectedEvent.title}" was rejected: ${rejectedEvent.rejectionReason}`,
        type: 'error',
        relatedEvent: rejectedEvent._id,
      },
      {
        user: admin._id,
        title: 'Pending Event Review',
        message: `"${pendingEvent1.title}" submitted by ${techOrg.name} is awaiting your approval.`,
        type: 'info',
        relatedEvent: pendingEvent1._id,
      },
    ]);

    console.log('Seed completed successfully!');
    console.log('Seeded Accounts:');
    console.log('  Admin:     admin@gmail.com / admin123');
    console.log('  Organizer: omkar@gmail.com / omkar123');
    console.log('  Student:   ronit@gmail.com / ronit123');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
};

seedDatabase();
