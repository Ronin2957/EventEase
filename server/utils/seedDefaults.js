const Category = require('../models/Category');

const DEFAULT_CATEGORIES = [
  {
    name: 'Technical',
    slug: 'technical',
    description: 'Hackathons, coding contests, robotics, and tech symposiums.',
    color: '#4f46e5',
    icon: 'cpu',
  },
  {
    name: 'Workshops',
    slug: 'workshops',
    description: 'Hands-on skill-building sessions, bootcamps, and labs.',
    color: '#0891b2',
    icon: 'wrench',
  },
  {
    name: 'Cultural',
    slug: 'cultural',
    description: 'Music, dance, drama, art exhibitions, and cultural fests.',
    color: '#db2777',
    icon: 'sparkles',
  },
  {
    name: 'Sports',
    slug: 'sports',
    description: 'Inter-college tournaments, athletics, and intramural leagues.',
    color: '#16a34a',
    icon: 'trophy',
  },
  {
    name: 'Educational',
    slug: 'educational',
    description: 'Seminars, guest lectures, career talks, and academic panels.',
    color: '#d97706',
    icon: 'book-open',
  },
  {
    name: 'Entertainment',
    slug: 'entertainment',
    description: 'Comedy nights, movie screenings, gaming nights, and socials.',
    color: '#9333ea',
    icon: 'film',
  },
];

const ensureDefaultCategories = async () => {
  for (const cat of DEFAULT_CATEGORIES) {
    await Category.updateOne(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true }
    );
  }
};

module.exports = { DEFAULT_CATEGORIES, ensureDefaultCategories };
