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
    name: 'Elena Vance',
    email: 'admin@voyageflow.demo',
    passwordHash: adminPass,
    role: 'admin',
    phone: '+1-555-0100',
    city: 'San Francisco',
  });

  const traveller = await userModel.create({
    name: 'Aarav Sharma',
    email: 'traveller@voyageflow.demo',
    passwordHash: travellerPass,
    role: 'traveller',
    phone: '+1-555-0142',
    city: 'Austin',
  });

  await userModel.updateProfile(traveller.id, {
    bio: 'Curious explorer who loves scenic rail journeys, coastal sunsets, and local street food.',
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
    name: 'Marco Rossi',
    email: 'partner@voyageflow.demo',
    passwordHash: partnerPass,
    role: 'provider',
    phone: '+1-555-0188',
    city: 'Athens',
    companyName: 'Horizon Trails & Stays',
  });

  const provider2 = await userModel.create({
    name: 'Sofia Lindqvist',
    email: 'alpine@voyageflow.demo',
    passwordHash: partnerPass,
    role: 'provider',
    phone: '+41-44-555-0199',
    city: 'Zurich',
    companyName: 'Alpine & Coastal Adventures',
  });

  const destinationsData = [
    {
      name: 'Santorini',
      country: 'Greece',
      region: 'Cyclades',
      category: 'Beach',
      bestSeason: 'April - October',
      averageBudget: 1450,
      isFeatured: true,
      description:
        'Iconic whitewashed cliffside villages overlooking the deep blue Aegean Sea, volcanic beaches, sunset views in Oia, and Mediterranean gastronomy.',
      highlights: ['Oia Sunset Cliffwalk', 'Caldera Catamaran Cruise', 'Ancient Akrotiri Ruins', 'Red Beach'],
      images: [
        'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?auto=format&fit=crop&w=1200&q=80',
      ],
      createdBy: admin.id,
    },
    {
      name: 'Kyoto',
      country: 'Japan',
      region: 'Kansai',
      category: 'Heritage',
      bestSeason: 'March - May, October - November',
      averageBudget: 1800,
      isFeatured: true,
      description:
        'Japan’s cultural heartland famed for thousands of vermilion torii gates, serene Zen rock gardens, bamboo groves, and preserved wooden machiya teahouses.',
      highlights: ['Fushimi Inari Shrine', 'Arashiyama Bamboo Grove', 'Gion Geisha District', 'Kinkaku-ji Pavilion'],
      images: [
        'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=1200&q=80',
      ],
      createdBy: admin.id,
    },
    {
      name: 'Interlaken & Swiss Alps',
      country: 'Switzerland',
      region: 'Bernese Oberland',
      category: 'Mountain',
      bestSeason: 'June - September, December - February',
      averageBudget: 2100,
      isFeatured: true,
      description:
        'Nestled between Lake Thun and Lake Brienz beneath towering snow-capped peaks, offering panoramic alpine trains, glacier hikes, and paragliding.',
      highlights: ['Jungfraujoch Top of Europe', 'Lauterbrunnen Waterfalls', 'Lake Brienz Cruise', 'Harder Kulm Ridge'],
      images: [
        'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80',
      ],
      createdBy: admin.id,
    },
    {
      name: 'Ubud & Uluwatu, Bali',
      country: 'Indonesia',
      region: 'Bali',
      category: 'Wellness',
      bestSeason: 'April - October',
      averageBudget: 950,
      isFeatured: true,
      description:
        'Lush emerald rice terraces, tranquil yoga retreats, sacred water temples, and dramatic limestone sea cliffs with world-class surf breaks.',
      highlights: ['Tegallalang Rice Terraces', 'Uluwatu Cliff Temple', 'Tirta Empul Purification', 'Nusa Penida Day Trip'],
      images: [
        'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1555400038-63f5ba517a47?auto=format&fit=crop&w=1200&q=80',
      ],
      createdBy: admin.id,
    },
    {
      name: 'Queenstown',
      country: 'New Zealand',
      region: 'Otago',
      category: 'Adventure',
      bestSeason: 'December - February, June - August',
      averageBudget: 1950,
      isFeatured: false,
      description:
        'The adventure capital of the world surrounded by the Southern Alps and Lake Wakatipu, ideal for fjord cruises, jet boating, and alpine trekking.',
      highlights: ['Milford Sound Fjord', 'Skyline Gondola & Luge', 'Shotover Canyon', 'Arrowtown Historic Walk'],
      images: [
        'https://images.unsplash.com/photo-1507699622108-4be3abd695ad?auto=format&fit=crop&w=1200&q=80',
      ],
      createdBy: provider2.id,
    },
    {
      name: 'Marrakech',
      country: 'Morocco',
      region: 'Marrakech-Safi',
      category: 'Heritage',
      bestSeason: 'March - May, September - November',
      averageBudget: 1100,
      isFeatured: false,
      description:
        'Vibrant imperial city bursting with terracotta medina alleys, spice souks, tranquil courtyard riads, and gateways to the Atlas Mountains.',
      highlights: ['Jemaa el-Fnaa Square', 'Jardin Majorelle', 'Bahia Palace', 'Agafay Desert Sunset'],
      images: [
        'https://images.unsplash.com/photo-1597212618440-806262de4f6b?auto=format&fit=crop&w=1200&q=80',
      ],
      createdBy: provider1.id,
    },
    {
      name: 'Reykjavik & Golden Circle',
      country: 'Iceland',
      region: 'Capital & South',
      category: 'Adventure',
      bestSeason: 'June - August, September - March (Aurora)',
      averageBudget: 2300,
      isFeatured: false,
      description:
        'Land of fire and ice featuring geothermal lagoons, cascading waterfalls, volcanic black-sand beaches, and Northern Lights expeditions.',
      highlights: ['Blue Lagoon Geothermal Spa', 'Gullfoss Waterfall', 'Thingvellir Rift Valley', 'Aurora Borealis Tour'],
      images: [
        'https://images.unsplash.com/photo-1504829857797-ddff29c27927?auto=format&fit=crop&w=1200&q=80',
      ],
      createdBy: provider2.id,
    },
    {
      name: 'Singapore',
      country: 'Singapore',
      region: 'Southeast Asia',
      category: 'City',
      bestSeason: 'February - April, July - September',
      averageBudget: 1500,
      isFeatured: false,
      description:
        'Futuristic garden city blending supertree conservatories, Michelin-recognized hawker centres, waterfront skylines, and multicultural neighbourhoods.',
      highlights: ['Gardens by the Bay', 'Marina Bay Waterfront', 'Kampong Glam', 'Sentosa Coastal Walk'],
      images: [
        'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1200&q=80',
      ],
      createdBy: admin.id,
    },
  ];

  const destinations = [];
  for (const d of destinationsData) {
    destinations.push(await destinationModel.create(d));
  }
  const [santorini, kyoto, swiss, bali, queenstown, marrakech, iceland, singapore] = destinations;

  const packagesData = [
    {
      providerId: provider1.id,
      destinationId: santorini.id,
      title: 'Santorini Caldera Sunset & Island Escape',
      type: 'Tour Package',
      price: 749,
      durationDays: 4,
      capacity: 12,
      description:
        'Four curated days across Oia, Fira, and the Aegean caldera including boutique cliffside stay, catamaran cruise with dinner, and local vineyard tasting.',
      inclusions: ['3 Nights Cliffside Boutique Stay', 'Daily Breakfast', 'Sunset Catamaran Cruise', 'Port Transfers'],
      images: [
        'https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'active',
    },
    {
      providerId: provider1.id,
      destinationId: kyoto.id,
      title: 'Kyoto Heritage & Tea Ceremony Trail',
      type: 'Tour Package',
      price: 890,
      durationDays: 5,
      capacity: 10,
      description:
        'Guided cultural immersion through Kyoto’s UNESCO temples, early-morning Arashiyama bamboo walk, private matcha ceremony, and Nara excursion.',
      inclusions: ['4 Nights Ryokan-Style Hotel', 'IC Transit Pass', 'Guided Shrine Walk', 'Matcha Tea Ceremony'],
      images: [
        'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1545569341-9eb8b30979d9?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'active',
    },
    {
      providerId: provider2.id,
      destinationId: swiss.id,
      title: 'Alpine Panorama Rail & Glacier Pass',
      type: 'Tour Package',
      price: 1120,
      durationDays: 4,
      capacity: 14,
      description:
        'Scenic cogwheel railway ascent to Jungfraujoch, Lauterbrunnen valley hike, and Lake Brienz boat cruise with Swiss chalet hospitality.',
      inclusions: ['3 Nights Alpine Chalet', 'Jungfraujoch Rail Ticket', 'Lake Brienz Cruise', 'Breakfast & Fondue Night'],
      images: [
        'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'active',
    },
    {
      providerId: provider1.id,
      destinationId: bali.id,
      title: 'Ubud Jungle Sanctuary Villa & Spa',
      type: 'Hotel',
      price: 420,
      durationDays: 3,
      capacity: 8,
      description:
        'Peaceful rainforest eco-villa overlooking the Ayung river valley with morning yoga sessions, Balinese massage, and organic farm breakfast.',
      inclusions: ['Private Pool Suite', 'Morning Yoga Class', '60-Min Balinese Spa', 'Airport Pickup'],
      images: [
        'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1555400038-63f5ba517a47?auto=format&fit=crop&w=1200&q=80',
      ],
      status: 'active',
    },
    {
      providerId: provider2.id,
      destinationId: queenstown.id,
      title: 'Milford Sound Fjord Flight & Cruise',
      type: 'Activity',
      price: 360,
      durationDays: 1,
      capacity: 16,
      description:
        'Full-day alpine adventure combining a scenic coach/cruise through Fiordland National Park with waterfall landings and picnic lunch.',
      inclusions: ['Scenic Fjord Cruise', 'Glass-Roof Coach Transfer', 'Picnic Lunch', 'Nature Guide'],
      images: ['https://images.unsplash.com/photo-1507699622108-4be3abd695ad?auto=format&fit=crop&w=1200&q=80'],
      status: 'active',
    },
    {
      providerId: provider1.id,
      destinationId: marrakech.id,
      title: 'Medina Heritage Riad & Atlas Day Trip',
      type: 'Tour Package',
      price: 540,
      durationDays: 3,
      capacity: 10,
      description:
        'Stay inside a restored courtyard riad with rooftop breakfast, guided souk artisans walk, and Atlas Mountains Berber valley excursion.',
      inclusions: ['2 Nights Boutique Riad', 'Medina Guided Tour', 'Atlas Valley Excursion', 'Mint Tea Welcome'],
      images: ['https://images.unsplash.com/photo-1597212618440-806262de4f6b?auto=format&fit=crop&w=1200&q=80'],
      status: 'active',
    },
    {
      providerId: provider2.id,
      destinationId: iceland.id,
      title: 'Golden Circle & Geothermal Lagoon Explorer',
      type: 'Activity',
      price: 295,
      durationDays: 1,
      capacity: 18,
      description:
        'Small-group expedition to Thingvellir, Strokkur geyser, and Gullfoss waterfall capped off with evening geothermal lagoon admission.',
      inclusions: ['Super-Jeep Transport', 'Lagoon Entry & Towel', 'Hot Chocolate & Pastries', 'Local Geologist Guide'],
      images: ['https://images.unsplash.com/photo-1504829857797-ddff29c27927?auto=format&fit=crop&w=1200&q=80'],
      status: 'active',
    },
    {
      providerId: provider1.id,
      destinationId: singapore.id,
      title: 'Marina Bay Skyline & Hawker Food Walk',
      type: 'Hotel',
      price: 580,
      durationDays: 3,
      capacity: 12,
      description:
        'Modern city-center boutique stay paired with an evening Gardens by the Bay pass and guided heritage hawker tasting tour.',
      inclusions: ['2 Nights City Hotel', 'Gardens Conservatory Pass', 'Guided Hawker Tasting', 'MRT EZ-Link Card'],
      images: ['https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1200&q=80'],
      status: 'active',
    },
  ];

  const packages = [];
  for (const p of packagesData) {
    packages.push(await packageModel.create(p));
  }

  await savedModel.toggle(traveller.id, santorini.id);
  await savedModel.toggle(traveller.id, swiss.id);

  const kyotoTrip = await tripModel.create({
    userId: traveller.id,
    destinationId: kyoto.id,
    destinationName: kyoto.name,
    title: 'Autumn Maple & Temples in Kyoto',
    startDate: '2026-11-10',
    endDate: '2026-11-14',
    travellers: 2,
    travellerNames: ['Aarav Sharma', 'Meera Sharma'],
    budget: 2400,
    notes: 'Focus on early morning shrine visits before crowds and traditional vegetarian shojin ryori dining.',
    status: 'booked',
  });

  await itineraryModel.create({
    tripId: kyotoTrip.id,
    dayNumber: 1,
    title: 'Arrive & Check-in at Higashiyama Ryokan',
    location: 'Higashiyama Ward, Kyoto',
    time: '14:00',
    category: 'Stay',
    notes: 'Drop luggage and enjoy welcome matcha.',
  });
  await itineraryModel.create({
    tripId: kyotoTrip.id,
    dayNumber: 1,
    title: 'Evening Walk in Gion & Pontocho Alley',
    location: 'Gion District',
    time: '18:30',
    category: 'Dining',
    notes: 'Look for lantern-lit wooden teahouses.',
  });
  await itineraryModel.create({
    tripId: kyotoTrip.id,
    dayNumber: 2,
    title: 'Sunrise Hike at Fushimi Inari Taisha',
    location: 'Fushimi Inari Shrine',
    time: '06:45',
    category: 'Sightseeing',
    notes: 'Climb up to Yotsutsuji intersection for city panorama.',
  });
  await itineraryModel.create({
    tripId: kyotoTrip.id,
    dayNumber: 3,
    title: 'Arashiyama Bamboo Grove & River Boat',
    location: 'Arashiyama',
    time: '08:30',
    category: 'Activity',
    notes: 'Visit Tenryu-ji garden right after the bamboo path.',
  });

  const santoriniTrip = await tripModel.create({
    userId: traveller.id,
    destinationId: santorini.id,
    destinationName: santorini.name,
    title: 'Aegean Summer Getaway',
    startDate: '2027-06-15',
    endDate: '2027-06-19',
    travellers: 2,
    travellerNames: ['Aarav Sharma', 'Meera Sharma'],
    budget: 2000,
    notes: 'Want sunset catamaran cruise and relaxed cliffside breakfast.',
    status: 'planning',
  });

  await itineraryModel.create({
    tripId: santoriniTrip.id,
    dayNumber: 1,
    title: 'Fira to Oia Cliffside Sunset Walk',
    location: 'Oia Castle',
    time: '17:30',
    category: 'Sightseeing',
    notes: 'Wear comfortable walking shoes.',
  });

  const completedBooking = await bookingModel.create({
    bookingRef: 'TRV-2026-ALP801',
    userId: traveller.id,
    packageId: packages[2].id,
    startDate: '2026-08-10',
    endDate: '2026-08-14',
    travellers: 2,
    travellerDetails: [{ name: 'Aarav Sharma' }, { name: 'Meera Sharma' }],
    specialRequests: 'Window seats on cogwheel train if possible',
    unitPrice: packages[2].price,
    total: packages[2].price * 2,
    status: 'Completed',
    paymentStatus: 'Paid (Test)',
    paymentMethod: 'Sandbox Test Card',
    paymentRef: 'SBX-ALP801-OK',
  });

  await bookingModel.create({
    bookingRef: 'TRV-2026-BAL404',
    userId: traveller.id,
    packageId: packages[3].id,
    startDate: '2026-09-04',
    endDate: '2026-09-07',
    travellers: 2,
    travellerDetails: [{ name: 'Aarav Sharma' }, { name: 'Meera Sharma' }],
    specialRequests: 'Vegetarian breakfast',
    unitPrice: packages[3].price,
    total: packages[3].price * 2,
    status: 'Completed',
    paymentStatus: 'Paid (Test)',
    paymentMethod: 'Sandbox UPI Test',
    paymentRef: 'SBX-BAL404-OK',
  });

  await bookingModel.create({
    bookingRef: 'TRV-2026-KYO202',
    userId: traveller.id,
    packageId: packages[1].id,
    tripId: kyotoTrip.id,
    startDate: '2026-11-10',
    endDate: '2026-11-14',
    travellers: 2,
    travellerDetails: [{ name: 'Aarav Sharma' }, { name: 'Meera Sharma' }],
    specialRequests: 'Vegetarian meals',
    unitPrice: packages[1].price,
    total: packages[1].price * 2,
    status: 'Confirmed',
    paymentStatus: 'Paid (Test)',
    paymentMethod: 'Sandbox Test Card',
    paymentRef: 'SBX-KYO202-OK',
  });

  await bookingModel.create({
    bookingRef: 'TRV-2026-SAN109',
    userId: traveller.id,
    packageId: packages[0].id,
    tripId: santoriniTrip.id,
    startDate: '2027-06-15',
    endDate: '2027-06-19',
    travellers: 2,
    travellerDetails: [{ name: 'Aarav Sharma' }, { name: 'Meera Sharma' }],
    specialRequests: 'Caldera-facing balcony if available',
    unitPrice: packages[0].price,
    total: packages[0].price * 2,
    status: 'Pending',
    paymentStatus: 'Paid (Test)',
    paymentMethod: 'Sandbox Demo Wallet',
    paymentRef: 'SBX-SAN109-OK',
  });

  await reviewModel.create({
    userId: traveller.id,
    packageId: packages[2].id,
    bookingId: completedBooking.id,
    rating: 5,
    title: 'Unforgettable views from Jungfraujoch!',
    comment:
      'Everything from the chalet check-in to the panoramic rail ascent was seamless. Our guide knew the best photo spots above the glacier.',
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
