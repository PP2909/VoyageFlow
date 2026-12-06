const bcrypt = require('bcryptjs');
const { connectDb, mongoose } = require('../config/db');
const userModel = require('../models/userModel');
const { User } = userModel;
const destinationModel = require('../models/destinationModel');
const { Destination } = destinationModel;
const packageModel = require('../models/packageModel');
const { Package } = packageModel;
const tripModel = require('../models/tripModel');
const { Trip } = tripModel;
const itineraryModel = require('../models/itineraryModel');
const { ItineraryItem } = itineraryModel;
const bookingModel = require('../models/bookingModel');
const { Booking } = bookingModel;
const reviewModel = require('../models/reviewModel');
const { Review } = reviewModel;
const savedModel = require('../models/savedModel');
const { SavedDestination } = savedModel;

const IMG_GOA = [
        'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
      ];
const IMG_JAIPUR = [
        'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=80',
      ];
const IMG_MANALI = [
        'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1605649487212-47bdab064df7?auto=format&fit=crop&w=1200&q=80',
      ];
const IMG_KERALA = [
        'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?auto=format&fit=crop&w=1200&q=80',
      ];
const IMG_RISHIKESH = [
        'https://images.unsplash.com/photo-1600100397608-f010f423b971?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1591018653367-9dd7b7e11e0f?auto=format&fit=crop&w=1200&q=80',
      ];
const IMG_VARANASI = [
        'https://images.unsplash.com/photo-1561359313-0639aad49ca6?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1627938823193-a7b1d1b1f7d5?auto=format&fit=crop&w=1200&q=80',
      ];
const IMG_LADAKH = [
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1626714485831-f8ea4f4ba3b7?auto=format&fit=crop&w=1200&q=80',
      ];
const IMG_MUMBAI = [
        'https://images.unsplash.com/photo-1529253355930-ddbe423a2ac7?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1200&q=80',
      ];

async function seedDatabase(force = false) {
  await connectDb();

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    return false;
  }

  if (force) {
    await Promise.all([
      Review.deleteMany({}),
      SavedDestination.deleteMany({}),
      Booking.deleteMany({}),
      ItineraryItem.deleteMany({}),
      Trip.deleteMany({}),
      Package.deleteMany({}),
      Destination.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  console.log('Seeding VoyageFlow MongoDB database...');

  const [adminPass, travellerPass, partnerPass] = await Promise.all([
    bcrypt.hash('Admin@123', 10),
    bcrypt.hash('Travel@123', 10),
    bcrypt.hash('Partner@123', 10),
  ]);

  const admin = await userModel.create({
    name: 'Priya Mehta',
    email: 'admin@voyageflow.demo',
    passwordHash: adminPass,
    role: 'admin',
    phone: '+91-98100-00100',
    city: 'Mumbai',
  });

  const traveller = await userModel.create({
    name: 'Aarav Sharma',
    email: 'traveller@voyageflow.demo',
    passwordHash: travellerPass,
    role: 'traveller',
    phone: '+91-98110-00142',
    city: 'New Delhi',
  });

  await userModel.updateProfile(traveller.id, {
    bio: 'Curious explorer who loves heritage forts, mountain roads, coastal sunsets, and local street food.',
    preferences: {
      travelStyle: 'Cultural & Scenic',
      budgetTier: 'Mid-range',
      preferredCategories: ['Heritage', 'Beach', 'Mountain'],
      dietaryNotes: 'Vegetarian options preferred',
    },
    savedTravellers: [
      { id: 'comp-1', name: 'Meera Sharma', relation: 'Spouse', ageGroup: 'Adult', notes: 'Window seat' },
      { id: 'comp-2', name: 'Kabir Sharma', relation: 'Sibling', ageGroup: 'Adult', notes: 'Adventure enthusiast' },
    ],
  });

  const provider1 = await userModel.create({
    name: 'Rohan Kapoor',
    email: 'partner@voyageflow.demo',
    passwordHash: partnerPass,
    role: 'provider',
    phone: '+91-98200-00188',
    city: 'Jaipur',
    companyName: 'Heritage Trails India',
  });

  const provider2 = await userModel.create({
    name: 'Ananya Iyer',
    email: 'alpine@voyageflow.demo',
    passwordHash: partnerPass,
    role: 'provider',
    phone: '+91-98300-00199',
    city: 'Manali',
    companyName: 'Himalayan & Coastal Adventures',
  });

  const destinationsData = [
    {
      name: 'Goa',
      country: 'India',
      region: 'Goa',
      category: 'Beach',
      bestSeason: 'November - March',
      averageBudget: 22000,
      isFeatured: true,
      description:
        'Sun-soaked beaches, Portuguese-era churches in Old Goa, lively beach shacks, spice plantations, and a famously relaxed coastal culture.',
      highlights: ['Baga & Calangute Beaches', 'Basilica of Bom Jesus', 'Fort Aguada Sunset', 'Dudhsagar Waterfalls'],
      images: IMG_GOA,
      createdBy: admin.id,
    },
    {
      name: 'Jaipur',
      country: 'India',
      region: 'Rajasthan',
      category: 'Heritage',
      bestSeason: 'October - March',
      averageBudget: 18000,
      isFeatured: true,
      description:
        'The Pink City of Rajasthan, famed for hilltop forts, royal palaces, bustling bazaars, block-print workshops, and rich Rajasthani cuisine.',
      highlights: ['Amer Fort', 'Hawa Mahal', 'City Palace', 'Johari Bazaar Walk'],
      images: IMG_JAIPUR,
      createdBy: admin.id,
    },
    {
      name: 'Manali',
      country: 'India',
      region: 'Himachal Pradesh',
      category: 'Mountain',
      bestSeason: 'March - June, December - February (Snow)',
      averageBudget: 25000,
      isFeatured: true,
      description:
        'A Himalayan valley town on the Beas river with snow-capped peaks, pine forests, apple orchards, and gateways to Solang Valley and Rohtang Pass.',
      highlights: ['Solang Valley', 'Atal Tunnel & Rohtang Pass', 'Hadimba Devi Temple', 'Old Manali Cafes'],
      images: IMG_MANALI,
      createdBy: admin.id,
    },
    {
      name: 'Alleppey & Munnar, Kerala',
      country: 'India',
      region: 'Kerala',
      category: 'Wellness',
      bestSeason: 'September - March',
      averageBudget: 28000,
      isFeatured: true,
      description:
        'Gentle backwater houseboats, emerald tea gardens, Ayurvedic retreats, and spice-scented hills in God’s Own Country.',
      highlights: ['Alleppey Houseboat Cruise', 'Munnar Tea Estates', 'Ayurvedic Spa Retreat', 'Kathakali Performance'],
      images: IMG_KERALA,
      createdBy: admin.id,
    },
    {
      name: 'Rishikesh',
      country: 'India',
      region: 'Uttarakhand',
      category: 'Adventure',
      bestSeason: 'September - November, February - May',
      averageBudget: 12000,
      isFeatured: false,
      description:
        'The yoga capital of the world on the banks of the Ganga, with white-water rafting, bungee jumping, riverside ashrams, and the evening Ganga Aarti.',
      highlights: ['Ganga White-Water Rafting', 'Laxman Jhula', 'Triveni Ghat Aarti', 'Beatles Ashram'],
      images: IMG_RISHIKESH,
      createdBy: provider2.id,
    },
    {
      name: 'Varanasi',
      country: 'India',
      region: 'Uttar Pradesh',
      category: 'Heritage',
      bestSeason: 'October - March',
      averageBudget: 10000,
      isFeatured: false,
      description:
        'One of the world’s oldest living cities, with ghats along the Ganga, ancient temples, silk weaving lanes, and the mesmerising evening Ganga Aarti.',
      highlights: ['Dashashwamedh Ghat Aarti', 'Kashi Vishwanath Temple', 'Sunrise Boat Ride', 'Sarnath'],
      images: IMG_VARANASI,
      createdBy: provider1.id,
    },
    {
      name: 'Leh & Ladakh',
      country: 'India',
      region: 'Ladakh',
      category: 'Adventure',
      bestSeason: 'June - September',
      averageBudget: 38000,
      isFeatured: false,
      description:
        'A high-altitude cold desert of stark mountains, turquoise lakes, ancient Buddhist monasteries, and some of the highest motorable passes in the world.',
      highlights: ['Pangong Tso Lake', 'Nubra Valley Dunes', 'Thiksey Monastery', 'Khardung La Pass'],
      images: IMG_LADAKH,
      createdBy: provider2.id,
    },
    {
      name: 'Mumbai',
      country: 'India',
      region: 'Maharashtra',
      category: 'City',
      bestSeason: 'November - February',
      averageBudget: 20000,
      isFeatured: false,
      description:
        'India’s city of dreams, blending colonial architecture, Marine Drive sunsets, Bollywood culture, iconic street food, and a restless coastal energy.',
      highlights: ['Gateway of India', 'Marine Drive', 'Elephanta Caves', 'Chowpatty Street Food'],
      images: IMG_MUMBAI,
      createdBy: admin.id,
    },
  ];

  const destinations = [];
  for (const d of destinationsData) {
    destinations.push(await destinationModel.create(d));
  }
  const [goa, jaipur, manali, kerala, rishikesh, varanasi, ladakh, mumbai] = destinations;

  const packagesData = [
    {
      providerId: provider1.id,
      destinationId: goa.id,
      title: 'Goa Beach Escape & Sunset Cruise',
      type: 'Tour Package',
      price: 18500,
      durationDays: 4,
      capacity: 12,
      description:
        'Four relaxed days across North and South Goa including a beachfront resort stay, Mandovi sunset cruise, Old Goa heritage walk, and a spice plantation lunch.',
      inclusions: ['3 Nights Beachfront Resort', 'Daily Breakfast', 'Sunset River Cruise', 'Airport Transfers'],
      images: IMG_GOA,
      status: 'active',
    },
    {
      providerId: provider1.id,
      destinationId: jaipur.id,
      title: 'Royal Rajasthan Heritage Trail',
      type: 'Tour Package',
      price: 15900,
      durationDays: 4,
      capacity: 10,
      description:
        'Guided immersion through Jaipur’s forts and palaces, an elephant-free Amer Fort sunrise visit, a block-printing workshop, and a traditional Rajasthani thali dinner.',
      inclusions: ['3 Nights Heritage Haveli Stay', 'Private AC Cab', 'Amer Fort Guided Tour', 'Block Printing Workshop'],
      images: IMG_JAIPUR,
      status: 'active',
    },
    {
      providerId: provider2.id,
      destinationId: manali.id,
      title: 'Manali Snow & Solang Valley Getaway',
      type: 'Tour Package',
      price: 21500,
      durationDays: 5,
      capacity: 14,
      description:
        'Himalayan escape with Volvo transfers from Delhi, Solang Valley snow activities, an Atal Tunnel drive, and cosy riverside stays in Old Manali.',
      inclusions: ['4 Nights Mountain Resort', 'Delhi-Manali Volvo', 'Solang Valley Activities', 'Breakfast & Dinner'],
      images: IMG_MANALI,
      status: 'active',
    },
    {
      providerId: provider1.id,
      destinationId: kerala.id,
      title: 'Kerala Houseboat & Ayurveda Retreat',
      type: 'Hotel',
      price: 14500,
      durationDays: 3,
      capacity: 8,
      description:
        'Overnight Alleppey houseboat on the backwaters followed by an Ayurvedic spa retreat with daily yoga and traditional Kerala sadya meals.',
      inclusions: ['1 Night Houseboat Stay', '2 Nights Ayurvedic Resort', 'Daily Yoga Session', 'Kerala Sadya Lunch'],
      images: IMG_KERALA,
      status: 'active',
    },
    {
      providerId: provider2.id,
      destinationId: rishikesh.id,
      title: 'Rishikesh Rafting & Camping Adventure',
      type: 'Activity',
      price: 3500,
      durationDays: 2,
      capacity: 16,
      description:
        'Weekend adventure with 16 km Ganga white-water rafting, riverside camping, a bonfire evening, and a guided sunrise yoga session.',
      inclusions: ['16 km River Rafting', 'Riverside Camp Stay', 'Bonfire & Dinner', 'Sunrise Yoga'],
      images: IMG_RISHIKESH,
      status: 'active',
    },
    {
      providerId: provider1.id,
      destinationId: varanasi.id,
      title: 'Varanasi Ghats & Ganga Aarti Experience',
      type: 'Tour Package',
      price: 9800,
      durationDays: 3,
      capacity: 10,
      description:
        'Spiritual and cultural journey with a sunrise boat ride, guided old-city temple walk, evening Ganga Aarti, and a day trip to Sarnath.',
      inclusions: ['2 Nights Ghat-View Hotel', 'Sunrise Boat Ride', 'Sarnath Day Trip', 'Local Guide'],
      images: IMG_VARANASI,
      status: 'active',
    },
    {
      providerId: provider2.id,
      destinationId: ladakh.id,
      title: 'Ladakh Pangong & Nubra Expedition',
      type: 'Tour Package',
      price: 32000,
      durationDays: 6,
      capacity: 12,
      description:
        'High-altitude circuit through Leh, Khardung La, Nubra Valley, and Pangong Tso with monastery visits and acclimatisation support.',
      inclusions: ['5 Nights Hotels & Camps', 'Inner Line Permits', 'Oxygen Support', 'Breakfast & Dinner'],
      images: IMG_LADAKH,
      status: 'active',
    },
    {
      providerId: provider1.id,
      destinationId: mumbai.id,
      title: 'Mumbai City Lights & Street Food Walk',
      type: 'Hotel',
      price: 11500,
      durationDays: 3,
      capacity: 12,
      description:
        'Boutique stay near Marine Drive with a Gateway of India heritage walk, Elephanta Caves ferry trip, and a guided Chowpatty street food tasting tour.',
      inclusions: ['2 Nights City Hotel', 'Elephanta Ferry Ticket', 'Guided Street Food Tour', 'Local Train Pass'],
      images: IMG_MUMBAI,
      status: 'active',
    },
  ];

  const packages = [];
  for (const p of packagesData) {
    packages.push(await packageModel.create(p));
  }

  await savedModel.toggle(traveller.id, goa.id);
  await savedModel.toggle(traveller.id, manali.id);

  const jaipurTrip = await tripModel.create({
    userId: traveller.id,
    destinationId: jaipur.id,
    destinationName: jaipur.name,
    title: 'Winter Heritage Trip to Jaipur',
    startDate: '2027-01-10',
    endDate: '2027-01-14',
    travellers: 2,
    travellerNames: ['Aarav Sharma', 'Meera Sharma'],
    budget: 45000,
    notes: 'Early morning fort visits before crowds and plenty of traditional vegetarian Rajasthani food.',
    status: 'booked',
  });

  await itineraryModel.create({
    tripId: jaipurTrip.id,
    dayNumber: 1,
    title: 'Arrive & Check-in at Heritage Haveli',
    location: 'Bani Park, Jaipur',
    time: '14:00',
    category: 'Stay',
    notes: 'Drop luggage and enjoy a welcome masala chai.',
  });
  await itineraryModel.create({
    tripId: jaipurTrip.id,
    dayNumber: 1,
    title: 'Evening Shopping at Johari Bazaar',
    location: 'Johari Bazaar',
    time: '18:30',
    category: 'Dining',
    notes: 'Try pyaaz kachori and lassi at the old city stalls.',
  });
  await itineraryModel.create({
    tripId: jaipurTrip.id,
    dayNumber: 2,
    title: 'Sunrise Visit to Amer Fort',
    location: 'Amer Fort',
    time: '07:30',
    category: 'Sightseeing',
    notes: 'Arrive early to avoid crowds and catch the golden light on the ramparts.',
  });
  await itineraryModel.create({
    tripId: jaipurTrip.id,
    dayNumber: 3,
    title: 'City Palace & Hawa Mahal',
    location: 'Old City, Jaipur',
    time: '09:30',
    category: 'Activity',
    notes: 'Pick up a combined ticket for City Palace and Jantar Mantar.',
  });

  const goaTrip = await tripModel.create({
    userId: traveller.id,
    destinationId: goa.id,
    destinationName: goa.name,
    title: 'Goa Beach Getaway',
    startDate: '2027-02-20',
    endDate: '2027-02-24',
    travellers: 2,
    travellerNames: ['Aarav Sharma', 'Meera Sharma'],
    budget: 40000,
    notes: 'Want a relaxed beachfront stay, a sunset river cruise, and fresh seafood.',
    status: 'planning',
  });

  await itineraryModel.create({
    tripId: goaTrip.id,
    dayNumber: 1,
    title: 'Sunset at Fort Aguada',
    location: 'Fort Aguada, Candolim',
    time: '17:30',
    category: 'Sightseeing',
    notes: 'Carry a light jacket for the sea breeze.',
  });

  const completedBooking = await bookingModel.create({
    bookingRef: 'TRV-2026-MNL801',
    userId: traveller.id,
    packageId: packages[2].id,
    startDate: '2026-08-10',
    endDate: '2026-08-15',
    travellers: 2,
    travellerDetails: [{ name: 'Aarav Sharma' }, { name: 'Meera Sharma' }],
    specialRequests: 'Ground-floor room if possible',
    unitPrice: packages[2].price,
    total: packages[2].price * 2,
    status: 'Completed',
    paymentStatus: 'Paid (Test)',
    paymentMethod: 'Sandbox UPI Test',
    paymentRef: 'SBX-MNL801-OK',
  });

  await bookingModel.create({
    bookingRef: 'TRV-2026-KER404',
    userId: traveller.id,
    packageId: packages[3].id,
    startDate: '2026-09-04',
    endDate: '2026-09-07',
    travellers: 2,
    travellerDetails: [{ name: 'Aarav Sharma' }, { name: 'Meera Sharma' }],
    specialRequests: 'Vegetarian meals',
    unitPrice: packages[3].price,
    total: packages[3].price * 2,
    status: 'Completed',
    paymentStatus: 'Paid (Test)',
    paymentMethod: 'Sandbox UPI Test',
    paymentRef: 'SBX-KER404-OK',
  });

  await bookingModel.create({
    bookingRef: 'TRV-2026-JAI202',
    userId: traveller.id,
    packageId: packages[1].id,
    tripId: jaipurTrip.id,
    startDate: '2027-01-10',
    endDate: '2027-01-14',
    travellers: 2,
    travellerDetails: [{ name: 'Aarav Sharma' }, { name: 'Meera Sharma' }],
    specialRequests: 'Vegetarian meals',
    unitPrice: packages[1].price,
    total: packages[1].price * 2,
    status: 'Confirmed',
    paymentStatus: 'Paid (Test)',
    paymentMethod: 'Sandbox Test Card',
    paymentRef: 'SBX-JAI202-OK',
  });

  await bookingModel.create({
    bookingRef: 'TRV-2026-GOA109',
    userId: traveller.id,
    packageId: packages[0].id,
    tripId: goaTrip.id,
    startDate: '2027-02-20',
    endDate: '2027-02-24',
    travellers: 2,
    travellerDetails: [{ name: 'Aarav Sharma' }, { name: 'Meera Sharma' }],
    specialRequests: 'Sea-facing room if available',
    unitPrice: packages[0].price,
    total: packages[0].price * 2,
    status: 'Pending',
    paymentStatus: 'Paid (Test)',
    paymentMethod: 'Sandbox UPI Test',
    paymentRef: 'SBX-GOA109-OK',
  });

  await reviewModel.create({
    userId: traveller.id,
    packageId: packages[2].id,
    bookingId: completedBooking.id,
    rating: 5,
    title: 'Snow, mountains and great hospitality!',
    comment:
      'From the Volvo ride to the Solang Valley snow activities, everything was smooth. Our host in Old Manali recommended the best cafes and viewpoints.',
  });

  console.log('MongoDB database seeded successfully.');
  return true;
}

async function seedIfEmpty() {
  return seedDatabase(false);
}

if (require.main === module) {
  const force = process.argv.includes('--force');
  seedDatabase(force)
    .then(async (ran) => {
      console.log(ran ? 'Seed complete.' : 'Database already contains data (use --force to reset).');
      await mongoose.disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed error:', err);
      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });
}

module.exports = {
  seedDatabase,
  seedIfEmpty,
};
