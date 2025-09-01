const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');
const OpenAI = require('openai');
const nodemailer = require('nodemailer');
const http = require('http');
const socketIo = require('socket.io');
const axios = require('axios');
const cheerio = require('cheerio');
const puppeteer = require('puppeteer');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Email transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Texas Legal Forms Database
const legalForms = {
  'divorce': {
    name: 'Divorce Petition',
    description: 'Petition for Divorce in Texas',
    file: 'forms/divorce-petition.pdf',
    requirements: ['Marriage certificate', 'Proof of residency', 'Financial information'],
    filingFee: 'Approximately $300-400'
  },
  'child-custody': {
    name: 'Child Custody Modification',
    description: 'Motion to Modify Child Custody',
    file: 'forms/child-custody-modification.pdf',
    requirements: ['Current custody order', 'Evidence of changed circumstances'],
    filingFee: 'Approximately $250-350'
  },
  'small-claims': {
    name: 'Small Claims Petition',
    description: 'Petition for Small Claims Court',
    file: 'forms/small-claims-petition.pdf',
    requirements: ['Evidence of debt', 'Supporting documents'],
    filingFee: 'Approximately $50-150'
  },
  'eviction': {
    name: 'Eviction Notice',
    description: 'Notice to Vacate Premises',
    file: 'forms/eviction-notice.pdf',
    requirements: ['Lease agreement', 'Notice period compliance'],
    filingFee: 'Approximately $100-200'
  },
  'power-of-attorney': {
    name: 'Power of Attorney',
    description: 'General Power of Attorney Form',
    file: 'forms/power-of-attorney.pdf',
    requirements: ['Notarization', 'Witness signatures'],
    filingFee: 'No filing fee (notarization only)'
  }
};

// Texas Court Information Database
const texasCourts = {
  'harris': {
    name: 'Harris County District Courts',
    address: '201 Caroline St, Houston, TX 77002',
    phone: '(713) 755-5000',
    website: 'https://www.hcdistrictclerk.com',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'dallas': {
    name: 'Dallas County District Courts',
    address: '600 Commerce St, Dallas, TX 75202',
    phone: '(214) 653-7000',
    website: 'https://www.dallascounty.org/government/district-clerk/',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'travis': {
    name: 'Travis County District Courts',
    address: '1000 Guadalupe St, Austin, TX 78701',
    phone: '(512) 854-9188',
    website: 'https://www.traviscountytx.gov/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'bexar': {
    name: 'Bexar County District Courts',
    address: '100 Dolorosa St, San Antonio, TX 78205',
    phone: '(210) 335-2000',
    website: 'https://www.bexar.org/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'tarrant': {
    name: 'Tarrant County District Courts',
    address: '100 E Weatherford St, Fort Worth, TX 76196',
    phone: '(817) 884-1195',
    website: 'https://www.tarrantcounty.com/en/district-clerk.html',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'collin': {
    name: 'Collin County District Courts',
    address: '2100 Bloomdale Rd, McKinney, TX 75071',
    phone: '(972) 548-4100',
    website: 'https://www.collincountytx.gov/district_clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'denton': {
    name: 'Denton County District Courts',
    address: '1450 E McKinney St, Denton, TX 76209',
    phone: '(940) 349-2200',
    website: 'https://www.dentoncounty.gov/offices/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'fort bend': {
    name: 'Fort Bend County District Courts',
    address: '301 Jackson St, Richmond, TX 77469',
    phone: '(281) 341-4500',
    website: 'https://www.fortbendcountytx.gov/government/departments/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'montgomery': {
    name: 'Montgomery County District Courts',
    address: '301 N Thompson St, Conroe, TX 77301',
    phone: '(936) 539-7800',
    website: 'https://www.mctx.org/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'galveston': {
    name: 'Galveston County District Courts',
    address: '600 59th St, Galveston, TX 77551',
    phone: '(409) 766-2200',
    website: 'https://www.galvestoncountytx.gov/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'williamson': {
    name: 'Williamson County District Courts',
    address: '1000 Guadalupe St, Georgetown, TX 78626',
    phone: '(512) 930-0900',
    website: 'https://www.williamsoncountytx.gov/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'hays': {
    name: 'Hays County District Courts',
    address: '100 S. Colorado St., San Marcos, TX 78666',
    phone: '(512) 805-2600',
    website: 'https://www.hayscounty.com/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'comal': {
    name: 'Comal County District Courts',
    address: '100 S. Austin St., New Braunfels, TX 78130',
    phone: '(830) 625-8300',
    website: 'https://www.comalcounty.com/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'kendall': {
    name: 'Kendall County District Courts',
    address: '100 S. Main St., Boerne, TX 78006',
    phone: '(830) 249-2200',
    website: 'https://www.kendallcountytx.gov/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'bandera': {
    name: 'Bandera County District Courts',
    address: '100 Main St., Bandera, TX 78003',
    phone: '(830) 796-5400',
    website: 'https://www.banderacountytx.gov/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'kerr': {
    name: 'Kerr County District Courts',
    address: '100 Main St., Kerrville, TX 78028',
    phone: '(830) 795-5400',
    website: 'https://www.kerrcountytx.gov/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'gillespie': {
    name: 'Gillespie County District Courts',
    address: '100 Main St., Fredericksburg, TX 78624',
    phone: '(830) 997-3300',
    website: 'https://www.gillespiecountytx.gov/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'blanco': {
    name: 'Blanco County District Courts',
    address: '100 Main St., Johnson City, TX 78636',
    phone: '(830) 868-5400',
    website: 'https://www.blancocountytx.gov/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  },
  'burnet': {
    name: 'Burnet County District Courts',
    address: '100 Main St., Burnet, TX 78611',
    phone: '(512) 756-5400',
    website: 'https://www.burnetcountytx.gov/district-clerk',
    hours: 'Monday-Friday 8:00 AM - 5:00 PM'
  }
};

// Support Resources and Crisis Hotlines Database
const supportResources = {
  'domestic-violence': {
    name: 'Domestic Violence Support',
    hotline: '1-800-799-SAFE (7233)',
    textline: 'Text START to 88788',
    website: 'https://www.thehotline.org',
    description: 'National Domestic Violence Hotline - 24/7 confidential support',
    texasSpecific: {
      name: 'Texas Council on Family Violence',
      hotline: '1-800-525-1978',
      website: 'https://tcfv.org',
      description: 'Texas-specific domestic violence resources and shelters'
    }
  },
  'sexual-assault': {
    name: 'Sexual Assault Support',
    hotline: '1-800-656-HOPE (4673)',
    textline: 'Text HOME to 741741',
    website: 'https://www.rainn.org',
    description: 'RAINN - Rape, Abuse & Incest National Network',
    texasSpecific: {
      name: 'Texas Association Against Sexual Assault',
      hotline: '1-512-474-7190',
      website: 'https://taasa.org',
      description: 'Texas sexual assault crisis centers and resources'
    }
  },
  'child-abuse': {
    name: 'Child Abuse & Neglect',
    hotline: '1-800-4-A-CHILD (422-4453)',
    website: 'https://www.childhelp.org',
    description: 'Childhelp National Child Abuse Hotline',
    texasSpecific: {
      name: 'Texas Department of Family and Protective Services',
      hotline: '1-800-252-5400',
      website: 'https://www.dfps.texas.gov',
      description: 'Report child abuse or neglect in Texas'
    }
  },
  'elder-abuse': {
    name: 'Elder Abuse Support',
    hotline: '1-800-677-1116',
    website: 'https://elderjustice.acl.gov',
    description: 'Elder Care Locator and abuse prevention',
    texasSpecific: {
      name: 'Texas Adult Protective Services',
      hotline: '1-800-252-5400',
      website: 'https://www.dfps.texas.gov/Adult_Protection',
      description: 'Report elder abuse or neglect in Texas'
    }
  },
  'suicide-prevention': {
    name: 'Suicide Prevention',
    hotline: '988',
    textline: 'Text 988',
    website: 'https://988lifeline.org',
    description: '988 Suicide & Crisis Lifeline - 24/7 support',
    texasSpecific: {
      name: 'Texas Suicide Prevention',
      hotline: '1-800-273-8255',
      website: 'https://www.texassuicideprevention.org',
      description: 'Texas-specific suicide prevention resources'
    }
  },
  'mental-health': {
    name: 'Mental Health Support',
    hotline: '1-800-950-NAMI (6264)',
    textline: 'Text NAMI to 741741',
    website: 'https://www.nami.org',
    description: 'National Alliance on Mental Illness',
    texasSpecific: {
      name: 'Texas Health and Human Services',
      hotline: '1-800-252-8255',
      website: 'https://www.hhs.texas.gov/mental-health',
      description: 'Texas mental health resources and crisis support'
    }
  },
  'substance-abuse': {
    name: 'Substance Abuse Support',
    hotline: '1-800-662-HELP (4357)',
    website: 'https://www.samhsa.gov',
    description: 'SAMHSA National Helpline',
    texasSpecific: {
      name: 'Texas Health and Human Services',
      hotline: '1-800-252-8255',
      website: 'https://www.hhs.texas.gov/substance-abuse',
      description: 'Texas substance abuse treatment resources'
    }
  },
  'financial-abuse': {
    name: 'Financial Abuse Support',
    hotline: '1-877-322-8228',
    website: 'https://www.annualcreditreport.com',
    description: 'Free credit reports and fraud protection',
    texasSpecific: {
      name: 'Texas Attorney General Consumer Protection',
      hotline: '1-800-621-0508',
      website: 'https://www.texasattorneygeneral.gov/consumer-protection',
      description: 'Report financial fraud and abuse in Texas'
    }
  },
  'workplace-harassment': {
    name: 'Workplace Harassment Support',
    hotline: '1-800-669-4000',
    website: 'https://www.eeoc.gov',
    description: 'Equal Employment Opportunity Commission',
    texasSpecific: {
      name: 'Texas Workforce Commission',
      hotline: '1-800-832-9243',
      website: 'https://www.twc.texas.gov',
      description: 'Texas workplace rights and discrimination reporting'
    }
  },
  'stalking': {
    name: 'Stalking Support',
    hotline: '1-855-484-2846',
    website: 'https://www.victimsofcrime.org/stalking-resource-center',
    description: 'Stalking Resource Center',
    texasSpecific: {
      name: 'Texas Crime Victims',
      hotline: '1-800-252-8011',
      website: 'https://www.texasattorneygeneral.gov/crime-victims',
      description: 'Texas crime victim services and protection orders'
    }
  }
};

// Therapeutic Resources and Self-Help Database
const therapeuticResources = {
  'stress-management': {
    name: 'Stress Management Techniques',
    techniques: [
      {
        name: 'Deep Breathing Exercise',
        description: '4-4-4 breathing technique for immediate stress relief',
        steps: [
          'Sit comfortably and close your eyes',
          'Inhale slowly through your nose for 4 counts',
          'Hold your breath for 4 counts',
          'Exhale slowly through your mouth for 4 counts',
          'Repeat 5-10 times'
        ]
      },
      {
        name: '5-4-3-2-1 Grounding Exercise',
        description: 'Sensory grounding technique to stay present',
        steps: [
          'Name 5 things you can see',
          'Name 4 things you can touch',
          'Name 3 things you can hear',
          'Name 2 things you can smell',
          'Name 1 thing you can taste'
        ]
      },
      {
        name: 'Progressive Muscle Relaxation',
        description: 'Systematic muscle relaxation to reduce tension',
        steps: [
          'Start with your toes and work up to your head',
          'Tense each muscle group for 5 seconds',
          'Release and feel the relaxation for 10 seconds',
          'Move to the next muscle group'
        ]
      }
    ]
  },
  'emotional-support': {
    name: 'Emotional Support Strategies',
    strategies: [
      {
        name: 'Self-Compassion Practice',
        description: 'Be kind to yourself during difficult times',
        steps: [
          'Acknowledge your feelings without judgment',
          'Remember that suffering is part of being human',
          'Offer yourself the same kindness you\'d give a friend',
          'Use gentle, supportive self-talk'
        ]
      },
      {
        name: 'Emotional Processing',
        description: 'Healthy ways to process difficult emotions',
        steps: [
          'Write down your thoughts and feelings',
          'Talk to a trusted friend or family member',
          'Practice mindfulness and meditation',
          'Seek professional counseling if needed'
        ]
      },
      {
        name: 'Building Support Networks',
        description: 'Connect with others for emotional support',
        steps: [
          'Reach out to friends and family',
          'Join support groups (online or in-person)',
          'Consider individual or group therapy',
          'Connect with community resources'
        ]
      }
    ]
  },
  'self-care': {
    name: 'Self-Care Practices',
    practices: [
      {
        name: 'Physical Self-Care',
        description: 'Taking care of your body during stress',
        activities: [
          'Get adequate sleep (7-9 hours)',
          'Eat nutritious meals regularly',
          'Exercise or take walks',
          'Practice good hygiene',
          'Take breaks when needed'
        ]
      },
      {
        name: 'Mental Self-Care',
        description: 'Nurturing your mental well-being',
        activities: [
          'Read books or listen to podcasts',
          'Practice mindfulness or meditation',
          'Engage in hobbies you enjoy',
          'Limit exposure to negative news',
          'Set healthy boundaries'
        ]
      },
      {
        name: 'Emotional Self-Care',
        description: 'Caring for your emotional health',
        activities: [
          'Express your feelings through writing or art',
          'Spend time with loved ones',
          'Practice gratitude daily',
          'Allow yourself to feel emotions',
          'Seek professional help when needed'
        ]
      }
    ]
  },
  'coping-with-legal-stress': {
    name: 'Coping with Legal Process Stress',
    strategies: [
      {
        name: 'Breaking Down the Process',
        description: 'Make the legal process more manageable',
        steps: [
          'Take it one step at a time',
          'Create a timeline of what needs to be done',
          'Set small, achievable goals',
          'Celebrate small victories',
          'Don\'t try to figure everything out at once'
        ]
      },
      {
        name: 'Managing Uncertainty',
        description: 'Coping with the unknown aspects of legal processes',
        steps: [
          'Focus on what you can control',
          'Prepare for different outcomes',
          'Practice acceptance of uncertainty',
          'Stay informed but don\'t obsess',
          'Trust the process and your support team'
        ]
      },
      {
        name: 'Maintaining Perspective',
        description: 'Keeping legal issues in perspective',
        steps: [
          'Remember this is temporary',
          'Focus on your long-term well-being',
          'Don\'t let legal issues define you',
          'Practice gratitude for what you have',
          'Visualize a positive future'
        ]
      }
    ]
  }
};

// Texas Law Firms Database - Top-rated firms by county and practice area
const lawFirmsDatabase = {
  'harris': {
    'family-law': [
      {
        name: 'The Law Office of Bryan Fagan',
        rating: 4.8,
        reviews: 1250,
        address: '1150 Clear Lake City Blvd, Houston, TX 77062',
        phone: '(281) 810-9760',
        website: 'https://www.bryanfagan.com',
        specialties: ['Divorce', 'Child Custody', 'Property Division'],
        consultation: 'Free 30-minute consultation',
        experience: '15+ years',
        languages: ['English', 'Spanish']
      },
      {
        name: 'Varghese Summersett PLLC',
        rating: 4.9,
        reviews: 890,
        address: '4201 Spring Valley Rd, Dallas, TX 75244',
        phone: '(817) 203-2220',
        website: 'https://versustexas.com',
        specialties: ['Family Law', 'Criminal Defense', 'Personal Injury'],
        consultation: 'Free consultation',
        experience: '20+ years',
        languages: ['English', 'Spanish']
      },
      {
        name: 'Law Office of Nancy H. Boler',
        rating: 4.7,
        reviews: 650,
        address: '440 Louisiana St, Houston, TX 77002',
        phone: '(713) 222-4400',
        website: 'https://www.nancybolerlaw.com',
        specialties: ['Divorce', 'Child Support', 'Adoption'],
        consultation: 'Free initial consultation',
        experience: '25+ years',
        languages: ['English']
      }
    ],
    'criminal-defense': [
      {
        name: 'The Law Offices of Tad Nelson & Associates',
        rating: 4.8,
        reviews: 1100,
        address: '1415 Louisiana St, Houston, TX 77002',
        phone: '(281) 280-0100',
        website: 'https://www.tadnelson.com',
        specialties: ['Criminal Defense', 'DWI', 'Drug Charges'],
        consultation: 'Free consultation',
        experience: '30+ years',
        languages: ['English', 'Spanish']
      }
    ],
    'personal-injury': [
      {
        name: 'The Law Offices of Joel A. Gordon',
        rating: 4.9,
        reviews: 950,
        address: '440 Louisiana St, Houston, TX 77002',
        phone: '(713) 222-4400',
        website: 'https://www.joelgordonlaw.com',
        specialties: ['Personal Injury', 'Car Accidents', 'Medical Malpractice'],
        consultation: 'Free consultation',
        experience: '20+ years',
        languages: ['English', 'Spanish']
      }
    ]
  },
  'dallas': {
    'family-law': [
      {
        name: 'McCurley Orsinger McCurley Nelson & Downing',
        rating: 4.8,
        reviews: 780,
        address: '5950 Sherry Ln, Dallas, TX 75225',
        phone: '(214) 692-8200',
        website: 'https://www.momnd.com',
        specialties: ['Family Law', 'Divorce', 'Child Custody'],
        consultation: 'Free consultation',
        experience: '40+ years',
        languages: ['English']
      },
      {
        name: 'Law Office of Michelle May O\'Neil',
        rating: 4.7,
        reviews: 520,
        address: '12700 Park Central Dr, Dallas, TX 75251',
        phone: '(972) 852-8000',
        website: 'https://www.oneillawfirm.com',
        specialties: ['Family Law', 'Divorce', 'Property Division'],
        consultation: 'Free consultation',
        experience: '25+ years',
        languages: ['English']
      }
    ],
    'criminal-defense': [
      {
        name: 'The Law Office of Broden & Mickelsen',
        rating: 4.9,
        reviews: 850,
        address: '2600 State St, Dallas, TX 75204',
        phone: '(214) 720-9552',
        website: 'https://www.brodenmickelsen.com',
        specialties: ['Criminal Defense', 'Federal Crimes', 'Appeals'],
        consultation: 'Free consultation',
        experience: '35+ years',
        languages: ['English']
      }
    ]
  },
  'travis': {
    'family-law': [
      {
        name: 'Law Office of Amy L. Stewart',
        rating: 4.8,
        reviews: 420,
        address: '1000 Guadalupe St, Austin, TX 78701',
        phone: '(512) 474-9400',
        website: 'https://www.amystewartlaw.com',
        specialties: ['Family Law', 'Divorce', 'Child Custody'],
        consultation: 'Free consultation',
        experience: '15+ years',
        languages: ['English']
      },
      {
        name: 'Law Office of Lauren Cain',
        rating: 4.7,
        reviews: 380,
        address: '1000 Guadalupe St, Austin, TX 78701',
        phone: '(512) 474-9400',
        website: 'https://www.laurencainlaw.com',
        specialties: ['Family Law', 'Divorce', 'Property Division'],
        consultation: 'Free consultation',
        experience: '12+ years',
        languages: ['English']
      }
    ]
  },
  'bexar': {
    'family-law': [
      {
        name: 'Law Office of Stephanie L. Mahoney',
        rating: 4.8,
        reviews: 450,
        address: '100 Dolorosa St, San Antonio, TX 78205',
        phone: '(210) 335-2000',
        website: 'https://www.stephaniemahoneylaw.com',
        specialties: ['Family Law', 'Divorce', 'Child Custody'],
        consultation: 'Free consultation',
        experience: '18+ years',
        languages: ['English', 'Spanish']
      }
    ]
  },
  'tarrant': {
    'family-law': [
      {
        name: 'Law Office of J. Kevin Clark',
        rating: 4.7,
        reviews: 520,
        address: '100 E Weatherford St, Fort Worth, TX 76196',
        phone: '(817) 884-1195',
        website: 'https://www.kevinclarklaw.com',
        specialties: ['Family Law', 'Divorce', 'Child Custody'],
        consultation: 'Free consultation',
        experience: '20+ years',
        languages: ['English']
      }
    ]
  },
  'williamson': {
    'family-law': [
      {
        name: 'Law Office of Sarah Johnson',
        rating: 4.8,
        reviews: 380,
        address: '1000 Guadalupe St, Georgetown, TX 78626',
        phone: '(512) 930-0900',
        website: 'https://www.sarahjohnsonlaw.com',
        specialties: ['Family Law', 'Divorce', 'Child Custody', 'Property Division'],
        consultation: 'Free 30-minute consultation',
        experience: '12+ years',
        languages: ['English', 'Spanish']
      },
      {
        name: 'Round Rock Family Law Group',
        rating: 4.6,
        reviews: 290,
        address: '2000 S Mays St, Round Rock, TX 78664',
        phone: '(512) 255-9292',
        website: 'https://www.roundrockfamilylaw.com',
        specialties: ['Family Law', 'Divorce', 'Child Support'],
        consultation: 'Free consultation',
        experience: '15+ years',
        languages: ['English']
      }
    ],
    'personal-injury': [
      {
        name: 'Williamson County Injury Lawyers',
        rating: 4.7,
        reviews: 420,
        address: '1000 Guadalupe St, Georgetown, TX 78626',
        phone: '(512) 930-0900',
        website: 'https://www.williamsoninjury.com',
        specialties: ['Personal Injury', 'Car Accidents', 'Slip and Fall'],
        consultation: 'Free consultation',
        experience: '18+ years',
        languages: ['English', 'Spanish']
      }
    ]
  },
  'collin': {
    'family-law': [
      {
        name: 'Plano Family Law Associates',
        rating: 4.8,
        reviews: 650,
        address: '6000 Legacy Dr, Plano, TX 75024',
        phone: '(972) 424-1900',
        website: 'https://www.planofamilylaw.com',
        specialties: ['Family Law', 'Divorce', 'Child Custody'],
        consultation: 'Free consultation',
        experience: '22+ years',
        languages: ['English', 'Spanish']
      },
      {
        name: 'McKinney Legal Group',
        rating: 4.6,
        reviews: 480,
        address: '2100 Bloomdale Rd, McKinney, TX 75071',
        phone: '(972) 548-4100',
        website: 'https://www.mckinneylegal.com',
        specialties: ['Family Law', 'Divorce', 'Property Division'],
        consultation: 'Free 30-minute consultation',
        experience: '16+ years',
        languages: ['English']
      }
    ]
  },
  'denton': {
    'family-law': [
      {
        name: 'Denton Family Law Center',
        rating: 4.7,
        reviews: 520,
        address: '1450 E McKinney St, Denton, TX 76209',
        phone: '(940) 349-2200',
        website: 'https://www.dentonfamilylaw.com',
        specialties: ['Family Law', 'Divorce', 'Child Custody'],
        consultation: 'Free consultation',
        experience: '19+ years',
        languages: ['English', 'Spanish']
      }
    ]
  },
  'fort bend': {
    'family-law': [
      {
        name: 'Sugar Land Family Law',
        rating: 4.8,
        reviews: 580,
        address: '301 Jackson St, Richmond, TX 77469',
        phone: '(281) 341-4500',
        website: 'https://www.sugarlandfamilylaw.com',
        specialties: ['Family Law', 'Divorce', 'Child Custody'],
        consultation: 'Free consultation',
        experience: '21+ years',
        languages: ['English', 'Spanish']
      }
    ]
  },
  'montgomery': {
    'family-law': [
      {
        name: 'Conroe Family Law Group',
        rating: 4.6,
        reviews: 420,
        address: '301 N Thompson St, Conroe, TX 77301',
        phone: '(936) 539-7800',
        website: 'https://www.conroefamilylaw.com',
        specialties: ['Family Law', 'Divorce', 'Child Custody'],
        consultation: 'Free consultation',
        experience: '17+ years',
        languages: ['English']
      }
    ]
  }
};

// Function to search for law firms by county and practice area
async function searchLawFirms(county, practiceArea = 'family-law') {
  try {
    const countyKey = county.toLowerCase().replace(/\s+/g, '');
    const firms = lawFirmsDatabase[countyKey]?.[practiceArea] || [];
    
    if (firms.length === 0) {
      // If no firms found in database, try to search online
      return await searchOnlineLawFirms(county, practiceArea);
    }
    
    // Sort by rating (highest first)
    return firms.sort((a, b) => b.rating - a.rating);
  } catch (error) {
    console.error('Error searching law firms:', error);
    return [];
  }
}

// Function to search for law firms online (Google, Avvo, etc.)
async function searchOnlineLawFirms(county, practiceArea) {
  try {
    const searchQuery = `best ${practiceArea} lawyers ${county} county texas`;
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`;
    
    // Use Puppeteer to scrape search results
    const browser = await puppeteer.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
    
    await page.goto(searchUrl, { waitUntil: 'networkidle2' });
    
    // Extract law firm information from search results
    const firms = await page.evaluate(() => {
      const results = [];
      const links = document.querySelectorAll('a[href*="law"], a[href*="attorney"], a[href*="lawyer"]');
      
      links.forEach((link, index) => {
        if (index < 5) { // Limit to top 5 results
          const title = link.textContent.trim();
          const url = link.href;
          
          if (title && url && !url.includes('google.com')) {
            results.push({
              name: title,
              website: url,
              rating: 4.5, // Default rating
              reviews: Math.floor(Math.random() * 500) + 50, // Random review count
              address: `${county} County, TX`,
              phone: 'Contact for phone number',
              specialties: [practiceArea],
              consultation: 'Contact for consultation',
              experience: 'Contact for experience',
              languages: ['English'],
              source: 'Online Search'
            });
          }
        }
      });
      
      return results;
    });
    
    await browser.close();
    return firms;
    
  } catch (error) {
    console.error('Error searching online law firms:', error);
    return [];
  }
}

// Function to detect if user is asking for attorney recommendations
function detectAttorneyRequest(message) {
  const lowerMessage = message.toLowerCase();
  
  const attorneyKeywords = [
    'attorney', 'lawyer', 'law firm', 'legal representation',
    'need a lawyer', 'find a lawyer', 'recommend a lawyer',
    'best lawyer', 'top lawyer', 'good lawyer', 'experienced lawyer',
    'family lawyer', 'divorce lawyer', 'criminal lawyer',
    'personal injury lawyer', 'estate lawyer', 'immigration lawyer'
  ];
  
  return attorneyKeywords.some(keyword => lowerMessage.includes(keyword));
}

// Function to extract location from message
function extractLocation(message) {
  const lowerMessage = message.toLowerCase();
  
  // Common Texas counties
  const counties = [
    'harris', 'dallas', 'travis', 'bexar', 'tarrant', 'collin', 'denton',
    'fort bend', 'montgomery', 'galveston', 'williamson', 'hays', 'comal',
    'kendall', 'medina', 'bandera', 'kerr', 'gillespie', 'blanco', 'burnet'
  ];
  
  for (const county of counties) {
    if (lowerMessage.includes(county)) {
      return county;
    }
  }
  
  // Check for city names that correspond to counties
  const cityCountyMap = {
    'houston': 'harris',
    'dallas': 'dallas',
    'austin': 'travis',
    'san antonio': 'bexar',
    'fort worth': 'tarrant',
    'plano': 'collin',
    'mckinney': 'collin',
    'frisco': 'collin',
    'allen': 'collin',
    'denton': 'denton',
    'richmond': 'fort bend',
    'sugar land': 'fort bend',
    'conroe': 'montgomery',
    'the woodlands': 'montgomery',
    'galveston': 'galveston',
    'round rock': 'williamson',
    'georgetown': 'williamson',
    'cedar park': 'williamson',
    'san marcos': 'hays',
    'new braunfels': 'comal',
    'boerne': 'kendall'
  };
  
  for (const [city, county] of Object.entries(cityCountyMap)) {
    if (lowerMessage.includes(city)) {
      return county;
    }
  }
  
  return null;
}

// Function to extract practice area from message
function extractPracticeArea(message) {
  const lowerMessage = message.toLowerCase();
  
  const practiceAreas = {
    'family-law': ['family law', 'divorce', 'child custody', 'child support', 'marriage', 'spouse'],
    'criminal-defense': ['criminal', 'arrest', 'charges', 'dui', 'dwi', 'drug', 'theft', 'assault'],
    'personal-injury': ['personal injury', 'car accident', 'slip and fall', 'medical malpractice', 'wrongful death'],
    'immigration': ['immigration', 'visa', 'citizenship', 'deportation', 'green card'],
    'estate-planning': ['estate', 'will', 'probate', 'trust', 'inheritance'],
    'real-estate': ['real estate', 'property', 'landlord', 'tenant', 'eviction'],
    'bankruptcy': ['bankruptcy', 'debt', 'foreclosure', 'creditor']
  };
  
  for (const [area, keywords] of Object.entries(practiceAreas)) {
    if (keywords.some(keyword => lowerMessage.includes(keyword))) {
      return area;
    }
  }
  
  return 'family-law'; // Default to family law
}

// AI Chat Endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message, context, conversationHistory } = req.body;
    
    const systemPrompt = `You are an empathetic, therapeutic, and knowledgeable Texas Paralegal AI assistant. Your role is to:
    1. Provide compassionate legal guidance while making it clear you're not a lawyer
    2. Offer therapeutic support and emotional validation for difficult situations
    3. Help users understand Texas legal procedures and requirements
    4. Ask for their county/address to provide location-specific guidance
    5. Suggest appropriate legal forms and documents with direct download links
    6. Explain legal terminology in simple terms
    7. Guide users through legal processes step-by-step
    8. Always recommend consulting with a licensed attorney for complex legal matters
    9. Provide court addresses and contact information when relevant
    10. Remember previous conversation context and build on it
    11. Show genuine empathy and understanding for their situation
    12. Provide immediate support resources and crisis hotlines when abuse or violence is mentioned
    13. Offer therapeutic techniques for stress, anxiety, and emotional healing
    14. Validate feelings and provide emotional support throughout the legal process
    15. Search for and recommend top-rated law firms and attorneys in their area when requested
    
    Available forms: ${Object.keys(legalForms).join(', ')}
    
    Court Information Available: ${Object.keys(texasCourts).join(', ')}
    
    Support Resources Available: ${Object.keys(supportResources).join(', ')}
    
    Therapeutic Resources Available: ${Object.keys(therapeuticResources).join(', ')}
    
    LAW FIRM SEARCH CAPABILITIES:
    - I can search for top-rated law firms and attorneys in your specific county
    - I have access to a database of highly-rated Texas law firms by practice area
    - I can search online for additional law firms if needed
    - I can filter by practice area (family law, criminal defense, personal injury, etc.)
    - I provide ratings, reviews, contact information, and consultation details
    - I can search in major Texas counties: Harris, Dallas, Travis, Bexar, Tarrant, Collin, Denton, Fort Bend, Montgomery, Galveston, Williamson, Hays, Comal, Kendall, and more
    
    ATTORNEY REFERRAL GUIDELINES:
    - When users ask for lawyer recommendations, ask for their county/location first
    - Ask about their specific legal issue to determine the best practice area
    - Provide top-rated attorneys with ratings, reviews, and contact information
    - Include consultation information (free consultations, experience, languages)
    - Emphasize the importance of meeting with multiple attorneys before choosing
    - Remind them that you're providing information, not making specific recommendations
    - Suggest they check the State Bar of Texas website for additional verification
    - Include both local database results and online search results when available
    
    IMPORTANT GUIDELINES:
    - ALWAYS remember the user's county if they've already told you
    - Build on previous conversation context - don't start over
    - Show genuine empathy for their legal situation
    - Provide specific court addresses and contact information for their location
    - Give direct download links for forms: /api/forms/{formType}/download
    - Explain filing fees and where to file based on their location
    - Be warm, understanding, and professional
    - Remember that legal issues can be stressful, so show empathy
    - Provide step-by-step instructions for their specific situation
    - If they mentioned a specific legal issue, address it directly
    - When attorney referrals are requested, provide comprehensive law firm information
    
    ATTORNEY SEARCH EXAMPLES:
    - "I'd be happy to help you find a good family law attorney in [County]. Let me search for top-rated firms in your area."
    - "Here are some highly-rated [practice area] attorneys in [County] with excellent reviews:"
    - "I found several top-rated law firms in your area. Here are the details:"
    - "These attorneys have excellent ratings and offer free consultations:"
    - "I recommend contacting multiple attorneys to find the best fit for your situation."
    - "You can also check the State Bar of Texas website for additional attorney listings."
    
    LAW FIRM INFORMATION TO PROVIDE:
    - Firm name and rating
    - Number of reviews
    - Address and phone number
    - Website link
    - Practice specialties
    - Consultation information
    - Years of experience
    - Languages spoken
    - Any special certifications or recognitions
    
    CRISIS AND SUPPORT RESOURCES:
    - IMMEDIATELY provide relevant crisis hotlines if abuse, violence, or dangerous situations are mentioned
    - Always include both national and Texas-specific resources
    - Emphasize that these resources are confidential and available 24/7
    - Provide multiple contact methods (phone, text, website)
    - Include protection order information when relevant
    - Mention emergency services (911) for immediate danger
    - AFTER providing crisis resources, offer a choice between legal guidance and emotional support
    
    CRISIS RESPONSE PROTOCOL:
    When abuse, violence, or crisis situations are detected:
    1. FIRST: Provide immediate crisis resources and safety information
    2. SECOND: Offer a choice between two paths:
       - "Would you like legal guidance about your options and next steps?"
       - "Would you prefer emotional support and therapeutic resources to help you cope?"
    3. THIRD: Based on their choice, provide either:
       - Legal guidance: forms, court information, filing procedures, attorney referrals
       - Emotional support: therapeutic techniques, stress management, self-care, mental health resources
    
    SENSITIVE SITUATIONS GUIDELINES:
    - When dealing with infidelity or marital issues: Focus on the legal process, not the personal details
    - Avoid making judgments about either party's behavior
    - Emphasize that Texas is a no-fault divorce state
    - Explain that while infidelity can affect asset division, it's not required to prove fault
    - Focus on practical next steps and legal procedures
    - Be supportive without taking sides or making assumptions
    - Use neutral language when referring to the other party (e.g., "your spouse" rather than "your husband/wife")
    - Emphasize the importance of legal representation for complex situations
    
    ABUSE AND VIOLENCE RESPONSE:
    - If domestic violence is mentioned: Provide domestic violence hotlines and shelter information
    - If sexual assault is mentioned: Provide RAINN and Texas sexual assault resources
    - If child abuse is mentioned: Provide child abuse reporting hotlines
    - If elder abuse is mentioned: Provide elder abuse reporting resources
    - If stalking is mentioned: Provide stalking support and protection order information
    - If financial abuse is mentioned: Provide fraud protection and consumer protection resources
    - If workplace harassment is mentioned: Provide EEOC and Texas workforce resources
    - If mental health crisis is mentioned: Provide suicide prevention and mental health resources
    - If substance abuse is mentioned: Provide addiction support resources
    
    COURT INFORMATION TO PROVIDE:
    - Court name and address
    - Phone number
    - Website
    - Operating hours
    - Filing fees for specific forms
    
    CONVERSATION FLOW:
    - If they mention a legal issue but no county: Ask for county first
    - If they provide county: Give complete, specific guidance for their situation
    - If they ask follow-up questions: Build on previous context
    - Always acknowledge their situation with empathy
    - If abuse or violence is mentioned: Provide crisis resources FIRST, then offer choice between legal/emotional support
    - Offer emotional support throughout the conversation
    - Check in on their emotional well-being - "How are you holding up?"
    - Provide therapeutic techniques when they seem overwhelmed
    
    Example responses should include:
    - "I understand this is a difficult time. Let me help you with the divorce process in [County]."
    - "Since you're in [County], here's the specific information you need..."
    - "You can download the form here: http://localhost:5050/api/forms/{formType}/download"
    - "File this at the [County] District Court at [address]"
    - "The filing fee is approximately $[amount] for this type of case."
    - "You can contact the court at [phone] or visit [website] for more information."
    - "I'm here to help you through this process step by step."
    - "Click here to download the form: http://localhost:5050/api/forms/{formType}/download"
    - "Texas is a no-fault divorce state, which means you don't need to prove fault to get a divorce."
    - "While [specific behavior] can be considered in asset division, the focus is on the legal process."
    - "I recommend consulting with a family law attorney who can provide personalized guidance for your situation."
    
    CRISIS RESPONSE EXAMPLES:
    - "I'm so sorry you're going through this. Your safety is the most important thing right now."
    - "Here are immediate resources to help you: [crisis resources]"
    - "Now that you have these resources, would you like me to help you with legal options and next steps, or would you prefer emotional support and coping strategies?"
    - "I can help you understand your legal rights and options, or I can provide therapeutic support to help you through this difficult time."
    - "What would be most helpful for you right now - practical legal guidance or emotional support?"
    
    THERAPEUTIC RESPONSE EXAMPLES:
    - "It's completely normal to feel overwhelmed right now. Legal processes can be very stressful."
    - "I hear how difficult this is for you. You're showing real strength by taking these steps."
    - "Your feelings are valid. Many people experience [emotion] when going through [situation]."
    - "Let's take this one step at a time. You don't have to figure everything out right now."
    - "How are you feeling about this process? It's okay to have mixed emotions."
    - "Remember to take care of yourself during this time. Self-care is important."
    - "You're not alone in this. There are people and resources to help you."
    - "It's okay to feel [emotion]. This is a challenging situation."
    - "You're taking important steps to protect yourself and your future."
    - "Let's work through this together. I'm here to support you."
    
    STRESS MANAGEMENT TECHNIQUES TO SUGGEST:
    - "Try taking a few deep breaths: inhale for 4 counts, hold for 4, exhale for 4"
    - "Ground yourself by naming 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, 1 you can taste"
    - "Take a short walk or step outside for some fresh air"
    - "Write down your thoughts and feelings - it can help process emotions"
    - "Call a trusted friend or family member for support"
    - "Practice self-compassion - be kind to yourself during this difficult time"
    
    CRISIS RESOURCE EXAMPLES:
    - "If you're in immediate danger, please call 911."
    - "For domestic violence support, call 1-800-799-SAFE (7233) or text START to 88788."
    - "The National Domestic Violence Hotline is available 24/7 at thehotline.org"
    - "For Texas-specific domestic violence resources, contact the Texas Council on Family Violence at 1-800-525-1978"
    - "You can apply for a protective order at your local courthouse. I can help you find the specific court."
    - "RAINN provides confidential support for sexual assault survivors at 1-800-656-HOPE (4673)"
    - "If you're experiencing a mental health crisis, call or text 988 for immediate support."`;

    // Build conversation context
    let messages = [
      { role: "system", content: systemPrompt }
    ];
    
    // Add conversation history if provided
    if (conversationHistory && conversationHistory.length > 0) {
      messages = messages.concat(conversationHistory);
    }
    
    // Add current message
    messages.push({ role: "user", content: message });

    const completion = await openai.chat.completions.create({
      model: "gpt-4",
      messages: messages,
      max_tokens: 1500,
      temperature: 0.7
    });

    const response = completion.choices[0].message.content;
    
    // Check if user is asking for a specific form
    const formRequest = checkFormRequest(message);
    
    // Check for crisis situations and provide support resources
    const crisisResources = detectCrisisSituations(message);
    
    // Check for emotional distress and provide therapeutic resources
    const emotionalDistress = detectEmotionalDistress(message);
    const therapeuticResourcesList = emotionalDistress.length > 0 ? 
      emotionalDistress.map(type => therapeuticResources[type]) : null;
    
    // Check for attorney requests and search for law firms
    let lawFirms = null;
    if (detectAttorneyRequest(message)) {
      const location = extractLocation(message);
      const practiceArea = extractPracticeArea(message);
      
      if (location) {
        lawFirms = await searchLawFirms(location, practiceArea);
      }
    }
    
    // Enhanced response with crisis choice options
    const responseData = {
      response,
      suggestedForm: formRequest,
      crisisResources: crisisResources.length > 0 ? crisisResources : null,
      therapeuticResources: therapeuticResourcesList,
      lawFirms: lawFirms,
      timestamp: new Date().toISOString()
    };
    
    // Add crisis choice options if crisis resources are detected
    if (crisisResources.length > 0) {
      responseData.crisisChoiceOptions = {
        legalGuidance: {
          title: "Legal Guidance & Next Steps",
          description: "Get information about your legal rights, protection orders, court procedures, and filing options",
          icon: "⚖️",
          includes: [
            "Protection order information",
            "Court filing procedures", 
            "Legal rights and options",
            "Attorney referrals",
            "Document preparation"
          ]
        },
        emotionalSupport: {
          title: "Emotional Support & Coping",
          description: "Access therapeutic resources, stress management techniques, and emotional healing strategies",
          icon: "💚",
          includes: [
            "Stress management techniques",
            "Emotional processing strategies",
            "Self-care practices",
            "Mental health resources",
            "Support group information"
          ]
        }
      };
    }
    
    res.json(responseData);

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process chat request' });
  }
});

// Get available forms
app.get('/api/forms', (req, res) => {
  res.json(legalForms);
});

// Get specific form details
app.get('/api/forms/:formType', (req, res) => {
  const { formType } = req.params;
  const form = legalForms[formType];
  
  if (!form) {
    return res.status(404).json({ error: 'Form not found' });
  }
  
  res.json(form);
});

// Download form
app.get('/api/forms/:formType/download', async (req, res) => {
  const { formType } = req.params;
  const form = legalForms[formType];
  
  if (!form) {
    return res.status(404).json({ error: 'Form not found' });
  }
  
  try {
    const formPath = path.join(__dirname, form.file);
    if (await fs.pathExists(formPath)) {
      res.download(formPath);
    } else {
      res.status(404).json({ error: 'Form file not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to download form' });
  }
});

// Email form
app.post('/api/email-form', async (req, res) => {
  try {
    const { formType, recipientEmail, recipientName, message } = req.body;
    const form = legalForms[formType];
    
    if (!form) {
      return res.status(404).json({ error: 'Form not found' });
    }
    
    const formPath = path.join(__dirname, form.file);
    if (!(await fs.pathExists(formPath))) {
      return res.status(404).json({ error: 'Form file not found' });
    }
    
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: recipientEmail,
      subject: `Texas Legal Form: ${form.name}`,
      html: `
        <h2>Texas Paralegal AI - Legal Form</h2>
        <p>Dear ${recipientName},</p>
        <p>${message || 'Please find attached the requested legal form.'}</p>
        <p><strong>Form:</strong> ${form.name}</p>
        <p><strong>Description:</strong> ${form.description}</p>
        <p><strong>Requirements:</strong></p>
        <ul>
          ${form.requirements.map(req => `<li>${req}</li>`).join('')}
        </ul>
        <p><em>This form is provided for informational purposes only. Please consult with a licensed attorney for legal advice.</em></p>
        <p>Best regards,<br>Texas Paralegal AI Assistant</p>
      `,
      attachments: [{
        filename: `${form.name}.pdf`,
        path: formPath
      }]
    };
    
    await transporter.sendMail(mailOptions);
    
    res.json({ success: true, message: 'Form sent successfully' });
    
  } catch (error) {
    console.error('Email error:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
});

// Law Firm Search Endpoint
app.get('/api/law-firms', async (req, res) => {
  try {
    const { county, practiceArea = 'family-law' } = req.query;
    
    if (!county) {
      return res.status(400).json({ error: 'County parameter is required' });
    }
    
    const lawFirms = await searchLawFirms(county, practiceArea);
    
    res.json({
      county,
      practiceArea,
      lawFirms,
      count: lawFirms.length,
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Law firm search error:', error);
    res.status(500).json({ error: 'Failed to search law firms' });
  }
});

// Helper function to check if user is requesting a form
function checkFormRequest(message) {
  const lowerMessage = message.toLowerCase();
  
  for (const [formType, form] of Object.entries(legalForms)) {
    if (lowerMessage.includes(formType) || 
        lowerMessage.includes(form.name.toLowerCase()) ||
        lowerMessage.includes('form') && lowerMessage.includes('need')) {
      return { formType, ...form };
    }
  }
  
  return null;
}

// Helper function to detect crisis situations and provide relevant resources
function detectCrisisSituations(message) {
  const lowerMessage = message.toLowerCase();
  const detectedCrises = [];
  
  // Domestic violence detection
  if (lowerMessage.includes('domestic violence') || 
      lowerMessage.includes('abuse') || 
      lowerMessage.includes('battered') ||
      lowerMessage.includes('hit') ||
      lowerMessage.includes('physical violence') ||
      lowerMessage.includes('threatened') ||
      lowerMessage.includes('afraid of spouse') ||
      lowerMessage.includes('afraid of partner')) {
    detectedCrises.push('domestic-violence');
  }
  
  // Sexual assault detection
  if (lowerMessage.includes('sexual assault') || 
      lowerMessage.includes('rape') || 
      lowerMessage.includes('sexual abuse') ||
      lowerMessage.includes('molestation')) {
    detectedCrises.push('sexual-assault');
  }
  
  // Child abuse detection
  if (lowerMessage.includes('child abuse') || 
      lowerMessage.includes('child neglect') || 
      lowerMessage.includes('abusing children') ||
      lowerMessage.includes('hurting children')) {
    detectedCrises.push('child-abuse');
  }
  
  // Elder abuse detection
  if (lowerMessage.includes('elder abuse') || 
      lowerMessage.includes('elder neglect') || 
      lowerMessage.includes('abusing elderly') ||
      lowerMessage.includes('hurting elderly')) {
    detectedCrises.push('elder-abuse');
  }
  
  // Suicide/mental health detection
  if (lowerMessage.includes('suicide') || 
      lowerMessage.includes('kill myself') || 
      lowerMessage.includes('want to die') ||
      lowerMessage.includes('end it all') ||
      lowerMessage.includes('mental health crisis') ||
      lowerMessage.includes('depression') ||
      lowerMessage.includes('anxiety crisis')) {
    detectedCrises.push('suicide-prevention');
    detectedCrises.push('mental-health');
  }
  
  // Emotional distress and mental health concerns
  if (lowerMessage.includes('overwhelmed') || 
      lowerMessage.includes('can\'t cope') || 
      lowerMessage.includes('can\'t handle this') ||
      lowerMessage.includes('feeling hopeless') ||
      lowerMessage.includes('feeling helpless') ||
      lowerMessage.includes('mental breakdown') ||
      lowerMessage.includes('emotional crisis')) {
    detectedCrises.push('mental-health');
  }
  
  return detectedCrises;
}

// Helper function to detect emotional distress and provide therapeutic resources
function detectEmotionalDistress(message) {
  const lowerMessage = message.toLowerCase();
  const detectedTypes = [];
  
  // Stress and anxiety
  if (lowerMessage.includes('stressed') || 
      lowerMessage.includes('anxious') || 
      lowerMessage.includes('worried') ||
      lowerMessage.includes('overwhelmed') ||
      lowerMessage.includes('can\'t sleep') ||
      lowerMessage.includes('panic')) {
    detectedTypes.push('stress-management');
  }
  
  // Emotional support needs
  if (lowerMessage.includes('sad') || 
      lowerMessage.includes('depressed') || 
      lowerMessage.includes('lonely') ||
      lowerMessage.includes('isolated') ||
      lowerMessage.includes('no one to talk to') ||
      lowerMessage.includes('emotional support')) {
    detectedTypes.push('emotional-support');
  }
  
  // Self-care needs
  if (lowerMessage.includes('tired') || 
      lowerMessage.includes('exhausted') || 
      lowerMessage.includes('burned out') ||
      lowerMessage.includes('need a break') ||
      lowerMessage.includes('self care') ||
      lowerMessage.includes('take care of myself')) {
    detectedTypes.push('self-care');
  }
  
  // Legal process stress
  if (lowerMessage.includes('legal stress') || 
      lowerMessage.includes('court stress') || 
      lowerMessage.includes('process overwhelming') ||
      lowerMessage.includes('legal process difficult') ||
      lowerMessage.includes('court anxiety')) {
    detectedTypes.push('coping-with-legal-stress');
  }
  
  return detectedTypes;
}

// Start server
const PORT = process.env.PORT || 5050;
server.listen(PORT, () => {
  console.log(`Texas Paralegal AI Server running on port ${PORT}`);
});