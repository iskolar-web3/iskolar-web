// The website copy as it was before the CMS. The server seeds its database
// from this (see scripts/exportCmsSeed.ts), and the site falls back to it when
// the content API cannot be reached. After seeding, edit content in the admin
// CMS, not here. Relative imports only (see schema.ts).

import { SITE_DESCRIPTION } from "../jsonLd";
import type {
	AboutContent,
	CmsContent,
	CmsImage,
	HomeContent,
	Partner,
	PartnersContent,
	ProductsContent,
	ProductsPageContent,
	SiteContent,
	SocialsContent,
	TeamContent,
	TeamMember,
	TeamProfileContent,
} from "./schema";
import { PRIVACY_SEED, TERMS_SEED } from "./seedLegal";

const SHARE_IMAGE: CmsImage = {
	src: "/preview.jpg",
	alt: "iSkolar, Funding Education With Integrity",
};

const link = (id: string, label: string, href: string) => ({
	id,
	visible: true,
	label,
	href,
});

const site: SiteContent = {
	header: {
		logo: { src: "/logo2.png", alt: "iSkolar" },
		links: [
			{
				id: "home",
				visible: true,
				label: "Home",
				href: "/",
				includeLiveProducts: false,
				items: [
					link("home", "Home", "/#home"),
					link("products", "Products", "/#products"),
					link("stories", "Stories", "/#testimonials"),
					link("ecosystem", "Ecosystem", "/#ecosystem"),
					link("press", "Press", "/#in-the-news"),
					link("faqs", "FAQs", "/#faqs"),
				],
			},
			{
				id: "products",
				visible: true,
				label: "Products",
				href: "/",
				includeLiveProducts: true,
				items: [link("all-products", "All Products", "/products")],
			},
			{
				id: "about",
				visible: true,
				label: "About",
				href: "/about",
				includeLiveProducts: false,
				items: [
					link(
						"company-overview",
						"Company Overview",
						"/about#company-overview",
					),
					link("mission-vision", "Mission & Vision", "/about#mission-vision"),
					link("partnerships", "Partnerships", "/about#partnerships"),
					link("team", "Our Team", "/about#team"),
					link("socials", "Socials", "/about/socials"),
				],
			},
		],
		cta: { visible: true, label: "Get Started", href: "/login" },
	},
	footer: {
		logo: { src: "/logo2.png", alt: "iSkolar" },
		description:
			"Tools for every step of a Filipino student's journey, from choosing a course to proving a diploma.",
		columns: [
			{
				id: "home",
				visible: true,
				heading: "Home",
				includeLiveProducts: false,
				links: [
					link("home", "Home", "/#home"),
					link("products", "Products", "/#products"),
					link("stories", "Stories", "/#testimonials"),
					link("ecosystem", "Ecosystem", "/#ecosystem"),
					link("press", "Press", "/#in-the-news"),
					link("faqs", "FAQs", "/#faqs"),
				],
			},
			{
				id: "products",
				visible: true,
				heading: "Products",
				includeLiveProducts: true,
				links: [link("all-products", "All Products", "/products")],
			},
			{
				id: "about",
				visible: true,
				heading: "About",
				includeLiveProducts: false,
				links: [
					link(
						"company-overview",
						"Company Overview",
						"/about#company-overview",
					),
					link("mission-vision", "Mission & Vision", "/about#mission-vision"),
					link("partnerships", "Partnerships", "/about#partnerships"),
					link("team", "Our Team", "/about#team"),
					link("socials", "Socials", "/about/socials"),
				],
			},
			{
				id: "legal",
				visible: true,
				heading: "Legal",
				includeLiveProducts: false,
				links: [
					link("privacy", "Privacy Policy", "/privacy-policy"),
					link("terms", "Terms & Conditions", "/terms-conditions"),
				],
			},
		],
		showSocialLinks: true,
		contactHeading: "Contact Us",
		contactEmail: "hello@iskolar.io",
		copyright: "© {year} iSkolar Technologies Inc. All rights reserved.",
		tagline: "Built For Students, Built By Students.",
	},
	chat: {
		enabled: true,
		avatar: { src: "/chatbot.png", alt: "iSkolar assistant" },
		teasers: [
			{
				id: "default",
				visible: true,
				page: "default",
				messages: [
					"Have questions? Ask me!",
					"Want to know about iSkolar?",
					"Not sure which product fits you?",
					"Are the products free? Ask me.",
					"Pwede ka ring magtanong sa Filipino!",
				].map((text, index) => ({ id: `t${index + 1}`, visible: true, text })),
			},
		],
	},
};

const noButton = { visible: false, label: "Visit", href: "" };

const products: ProductsContent = {
	items: [
		{
			id: "pathfinder",
			visible: true,
			name: "PathFinder",
			logo: { src: "/products/PathFinder.webp", alt: "PathFinder logo" },
			stage: "Choose a course",
			tagline: "Find the college course that fits who you are.",
			description:
				"A short visual survey matches you with five courses, each with a match score, starting salary, and board exam indicator.",
			audience: "Senior high students",
			status: "Soon",
			button: noButton,
		},
		{
			id: "review",
			visible: true,
			name: "Review",
			logo: { src: "/products/Review.webp", alt: "Review logo" },
			stage: "Pass the entrance exam",
			tagline:
				"Prepare for college entrance exams and tech certifications with real mock exams.",
			description:
				"Timed and review modes, courses from trusted review centers, and certification prep for tech careers.",
			audience: "Senior high and college students",
			status: "Soon",
			button: noButton,
		},
		{
			id: "iskolar",
			visible: true,
			name: "iSkolar",
			logo: { src: "/logo.png", alt: "iSkolar logo" },
			stage: "Fund your studies",
			tagline: "Discover, apply for, and track scholarships in one place.",
			description:
				"Sponsors post programs, students apply online, and every disbursement is recorded transparently.",
			audience: "Students, sponsors, and schools",
			status: "Live",
			button: { visible: true, label: "Visit", href: "/register" },
		},
		{
			id: "academy",
			visible: true,
			name: "Academy",
			logo: { src: "/products/Academy.webp", alt: "Academy logo" },
			stage: "Build what you learn",
			tagline: "Show your projects to the people looking for them.",
			description:
				"Ship a working MVP, pass a quality review, and get discovered by sponsors, recruiters, and investors. Thesis grants help early ideas start.",
			audience: "College builders and sponsors",
			status: "Live",
			button: {
				visible: true,
				label: "Visit",
				href: "https://academy.iskolar.io",
			},
		},
		{
			id: "vocation",
			visible: true,
			name: "Vocation",
			logo: { src: "/products/Vocation.webp", alt: "Vocation logo" },
			stage: "Land your first internship",
			tagline: "Find internships and OJT, and book time with career coaches.",
			description:
				"A verified company directory, one click apply, and coaching programs built for students.",
			audience: "Students, coaches, and employers",
			status: "Live",
			button: {
				visible: true,
				label: "Visit",
				href: "https://vocation.iskolar.io",
			},
		},
		{
			id: "verity",
			visible: true,
			name: "Verity",
			logo: { src: "/products/Verity.webp", alt: "Verity logo" },
			stage: "Prove what you earned",
			tagline: "Tamper proof diplomas and transcripts anyone can verify.",
			description:
				"Registrars issue credentials anchored on the blockchain. Only a fingerprint goes on chain, never personal data.",
			audience: "Registrars, students, and employers",
			status: "Pilot",
			button: noButton,
		},
	],
};

type PartnerSeed = [
	id: string,
	name: string,
	tierId: string,
	logo: string,
	logoStyle: Partner["logoStyle"],
	stripHeight: number,
	description: string,
	href: string,
	linkLabel: string,
];

const localPartners: PartnerSeed[] = [
	[
		"byc-ventures",
		"BYC Ventures",
		"strategic",
		"/partnerships/byc-ventures.png",
		"solid",
		11,
		"BYC Ventures is working with iSkolar to design and scale verifiable credential infrastructure, turning student records into portable, tamper-proof achievement.",
		"https://byc.ventures",
		"byc.ventures",
	],
	[
		"qbo-innovation-hub",
		"QBO Innovation Hub",
		"strategic",
		"/partnerships/qbo-innovation.png",
		"duotone",
		13,
		"QBO Innovation Hub is the Philippines' first public private startup platform, giving iSkolar mentorship, investor access, and a national network of founders building for impact.",
		"https://www.qboinnovation.com/",
		"qboinnovation.com",
	],
	[
		"tutorials-dojo",
		"Tutorials Dojo",
		"company",
		"/partnerships/tutorials-dojo.png",
		"solid",
		11,
		"Tutorials Dojo lends iSkolar its experience building learning products at scale, guiding how students discover scholarships and prepare for the opportunities that fit them.",
		"https://tutorialsdojo.com",
		"tutorialsdojo.com",
	],
	[
		"jia-talent-vault",
		"Jia Talent Vault",
		"company",
		"/partnerships/jia-whitecloak.png",
		"solid",
		8,
		"Jia Talent Vault by WhiteCloak is a talent and internship platform built for the same vocation students iSkolar serves, giving them a place to turn verified scholarship achievements into internship and career opportunities.",
		"https://talentvault.hellojia.ai",
		"talentvault.hellojia.ai",
	],
	[
		"wps-office",
		"WPS Office",
		"company",
		"/partnerships/wps-office.webp",
		"solid",
		8,
		"WPS Office is an office productivity suite bringing its education perks to the iSkolar community, giving Filipino learners and educators more tools for their studies and work.",
		"https://global.wps.com/activity/web/education-zone/share?entry_source=promo_link&promo_code=PH_EDU_PERKS_ISKOLAR",
		"wps.com",
	],
	[
		"cryptita-plays",
		"Cryptita Plays",
		"community",
		"/partnerships/cryptita-plays.webp",
		"solid",
		20,
		"Cryptita Plays runs an engaged Web3 community that helps iSkolar introduce transparent, blockchain backed scholarships to a wider student audience.",
		"https://cryptitaplays.org",
		"cryptitaplays.org",
	],
	[
		"startup-machine",
		"Startup Machine",
		"community",
		"/partnerships/startup-machine.webp",
		"solid",
		18,
		"Startup Machine is a startup community and publication that featured iSkolar in its newsletter, helping the platform reach founders, builders, and students.",
		"https://www.facebook.com/startupmachine",
		"facebook.com/startupmachine",
	],
	[
		"pdyn-technologies",
		"PDYN Technologies",
		"community",
		"/partnerships/pdyn-technologies.webp",
		"solid",
		16,
		"PDYN Technologies is a technology company that has joined iSkolar's circle of partners, supporting the platform as it builds scholarship infrastructure for students and sponsors across the Philippines.",
		"https://www.facebook.com/profile.php?id=61595269470373",
		"PDYN Technologies on Facebook",
	],
	[
		"tech-kubo",
		"Tech Kubo",
		"community",
		"/partnerships/tech-kubo.webp",
		"duotone",
		20,
		"Tech Kubo extends iSkolar's reach to student developers through its free hands-on labs platform, connecting scholarship opportunities with learners actively building technical skills and portfolios.",
		"https://techkubo.com/",
		"techkubo.com",
	],
	[
		"aws-learning-club-heron",
		"AWS Learning Club Heron",
		"community",
		"/partnerships/aws-learning-club-heron.webp",
		"duotone",
		20,
		"AWS Learning Club Heron is a student-led cloud community, founded alongside iSkolar, that connects the platform with learners building practical AWS skills and cloud expertise.",
		"https://www.facebook.com/awslearningclubheron",
		"awslearningclub.org",
	],
	[
		"aws-sbg-up-mindanao",
		"AWS Student Builder Group UP Mindanao",
		"community",
		"/partnerships/aws-up-mindanao.webp",
		"duotone",
		16,
		"AWS Student Builder Group UP Mindanao is a student-led cloud community in Davao City, bringing iSkolar to University of the Philippines Mindanao learners who are building hands-on AWS skills.",
		"https://www.facebook.com/awscc.up",
		"facebook.com/awscc.up",
	],
	[
		"aws-sbg-tempest",
		"AWS Student Builder Group Tempest",
		"community",
		"/partnerships/aws-sbg-tempest.webp",
		"duotone",
		16,
		"AWS Student Builder Group Tempest is a student cloud community in Muntinlupa City, connecting iSkolar with learners who are building hands-on AWS skills.",
		"https://www.facebook.com/AWSSBG.Tempest",
		"facebook.com/AWSSBG.Tempest",
	],
	[
		"aws-ug-enovators",
		"AWS User Group e:Novators",
		"community",
		"/partnerships/aws-user-group-enovators.webp",
		"duotone",
		16,
		"AWS User Group e:Novators is a student community under AWS User Group Philippines that grows young innovators and technopreneurs, opening iSkolar to student builders through cloud learning and community events.",
		"https://www.facebook.com/awsugenovatorsph",
		"facebook.com/awsugenovatorsph",
	],
	[
		"seekers-guild",
		"Seekers Guild",
		"community",
		"/partnerships/seekers-guild-mark.png",
		"solid",
		18,
		"Seekers Guild is a community of students, builders, and young professionals that gathers through meetups and events, helping iSkolar reach learners who are looking for their next opportunity.",
		"https://www.linkedin.com/company/seekersguildcommunity/",
		"linkedin.com/company/seekersguildcommunity",
	],
	[
		"workflow-ph",
		"WorkFlow PH",
		"community",
		"/partnerships/workflow-ph-mark.png",
		"solid",
		6,
		"WorkFlow PH is a volunteer driven community building the automation landscape of the Philippines, introducing iSkolar to learners and builders who are putting automation to work.",
		"https://www.facebook.com/WorkFlowPH",
		"facebook.com/WorkFlowPH",
	],
];

const globalPartners: [
	id: string,
	name: string,
	logo: string,
	wordmark: boolean,
][] = [
	["claude", "Claude", "/ecosystem/claude.svg", false],
	["notion", "Notion", "/ecosystem/notion.svg", false],
	["linear", "Linear", "/ecosystem/linear.svg", false],
	["sentry", "Sentry", "/ecosystem/sentry-mark.png", false],
	["mixpanel", "Mixpanel", "/ecosystem/mixpanel.png", true],
	["granola", "Granola", "/ecosystem/granola-mark.png", false],
	["clickhouse", "ClickHouse", "/ecosystem/clickhouse-icon.png", false],
	["mongodb", "MongoDB", "/ecosystem/mongodb.png", false],
	["databricks", "Databricks", "/ecosystem/databricks.png", false],
	["neon", "Neon", "/ecosystem/neon.png", false],
];

const partners: PartnersContent = {
	tiers: [
		{
			id: "global",
			visible: true,
			name: "Global Ecosystem Partner",
			title: "Global Ecosystem Partners",
			description:
				"The global technology companies supporting iSkolar through startup grants and resources to empower students.",
			href: "",
			style: "featured",
			showOnAbout: false,
		},
		{
			id: "strategic",
			visible: true,
			name: "Strategic Incubation Partner",
			title: "Strategic Incubation Partners",
			description:
				"The technology companies, startup hubs, and mentors providing capital, technical guidance, and networks to help build iSkolar.",
			href: "/about#partnerships",
			style: "stack",
			showOnAbout: true,
		},
		{
			id: "company",
			visible: true,
			name: "Company Partner",
			title: "Company Partners",
			description:
				"The companies helping turn credentials and scholarship achievements into career opportunities.",
			href: "/about#partnerships",
			style: "stack",
			showOnAbout: true,
		},
		{
			id: "community",
			visible: true,
			name: "Community Partner",
			title: "Community Partners",
			description:
				"The communities connecting iSkolar with students, learners, and campuses across the Philippines.",
			href: "/about#partnerships",
			style: "grid",
			showOnAbout: true,
		},
	],
	items: [
		...localPartners.map(
			([
				id,
				name,
				tierId,
				logo,
				logoStyle,
				stripHeight,
				description,
				href,
				linkLabel,
			]): Partner => ({
				id,
				visible: true,
				name,
				tierId,
				logo: { src: logo, alt: name },
				logoStyle,
				wordmark: false,
				description,
				linkLabel,
				href,
				showInStrip: true,
				stripHeight,
			}),
		),
		...globalPartners.map(
			([id, name, logo, wordmark]): Partner => ({
				id,
				visible: true,
				name,
				tierId: "global",
				logo: { src: logo, alt: name },
				logoStyle: "solid",
				wordmark,
				description: "",
				linkLabel: "",
				href: "",
				showInStrip: true,
				stripHeight: wordmark ? 6 : 8,
			}),
		),
	],
};

const member = (
	slug: string,
	name: string,
	role: string,
	groupId: string,
	photo: string,
	linkedin: string,
): TeamMember => ({
	id: slug,
	visible: true,
	slug,
	name,
	role,
	groupId,
	photo: { src: photo, alt: `${name}, ${role} at iSkolar` },
	bio: "",
	linkedin,
});

const team: TeamContent = {
	groups: [
		{
			id: "founders",
			visible: true,
			title: "Founders",
			label: "Founder",
			kind: "people",
			productId: "",
			url: "",
		},
		{
			id: "core",
			visible: true,
			title: "Core Team",
			label: "Core Team",
			kind: "people",
			productId: "",
			url: "",
		},
		{
			id: "academy",
			visible: true,
			title: "Academy Team",
			label: "",
			kind: "product",
			productId: "academy",
			url: "https://academy.iskolar.io",
		},
		{
			id: "vocation",
			visible: true,
			title: "Vocation Team",
			label: "",
			kind: "product",
			productId: "vocation",
			url: "https://vocation.iskolar.io",
		},
	],
	members: [
		member(
			"justin-luzano",
			"Justin Luzano",
			"Chief Executive Officer",
			"founders",
			"/team/CEO.jpg",
			"https://www.linkedin.com/in/justinluzano23/",
		),
		member(
			"louigie-caminoy",
			"Louigie Caminoy",
			"Chief Technology Officer",
			"founders",
			"/team/CTO.jpg",
			"https://www.linkedin.com/in/louie1221",
		),
		member(
			"adam-ruadilla",
			"Adam Ruadilla",
			"Chief Operating Officer",
			"founders",
			"/team/COO.jpg",
			"https://www.linkedin.com/in/adam-ruadilla/",
		),
		member(
			"jeselle-francisco",
			"Jeselle Francisco",
			"Chief Financial Officer",
			"founders",
			"/team/CFO.jpg",
			"https://www.linkedin.com/in/maria-jeselle-francisco-736491369/",
		),
		member(
			"chrysler-anonuevo",
			"Chrysler Añonuevo",
			"Chief Growth Officer",
			"core",
			"/team/CGO.jpg",
			"https://www.linkedin.com/in/hryscript/",
		),
		member(
			"giordan-nuez",
			"Giordan Nuez",
			"Director of Engineering",
			"core",
			"/team/Director-of-Engineering.jpg",
			"https://www.linkedin.com/in/giordan-nuez-b8924838b/",
		),
		member(
			"cristian-obida",
			"Cristian Obida",
			"Director of Research & Compliance",
			"core",
			"/team/Director-of-Research-and-Compliance.jpg",
			"https://www.linkedin.com/in/cristian-r-obida-96a36b28a/",
		),
		member(
			"juliet-daphne-tariman",
			"Juliet Daphne Tariman",
			"Director of Community & Growth",
			"core",
			"/team/Director-of-Community-and-Growth.jpg",
			"https://www.linkedin.com/in/juliet-daphne-e-tariman-2022b1236/",
		),
		member(
			"arah-mejidana",
			"Arah Mejidana",
			"Director of Creatives",
			"core",
			"/team/Director-of-Creatives.jpg",
			"https://www.linkedin.com/in/arah-mejidana-a12945398/",
		),
		member(
			"joshua-armojallas",
			"Joshua Armojallas",
			"Principal Software Engineer",
			"core",
			"/team/Principal-Software-Engineer.jpg",
			"https://www.linkedin.com/in/clbjsh/",
		),
		// Hidden until Jabez Antinero's profile is ready to publish: add a
		// photo and turn it on in the CMS.
		{
			id: "jabez-antinero",
			visible: false,
			slug: "jabez-antinero",
			name: "Jabez Antinero",
			role: "Partnerships & Outreach Lead",
			groupId: "core",
			bio: "",
			linkedin: "",
		},
		member(
			"emmanuel-mutas",
			"Emmanuel Mutas",
			"Defensive Security Engineer",
			"core",
			"/team/Defensive-Security-Engineer.jpg",
			"https://www.linkedin.com/in/manel04/",
		),
		member(
			"john-richie-campo",
			"John Richie Campo",
			"Offensive Security Engineer",
			"core",
			"/team/Offensive-Security-Engineer.jpg",
			"https://www.linkedin.com/in/john-richie-campo/",
		),
		member(
			"mathew-angelo-balanlay",
			"Mathew Angelo Balanlay",
			"DevOps Engineer",
			"core",
			"/team/Devops-Engineer.jpg",
			"https://www.linkedin.com/in/mathew-angelo-balanlay-14b703357/",
		),
		member(
			"aj-goze",
			"Aj Goze",
			"Business Operations Associate",
			"core",
			"/team/Business-Operations-Associate.jpg",
			"https://www.linkedin.com/in/aj-goze-6079ab365/",
		),
		member(
			"geinel-dungao",
			"Geinel Dungao",
			"Full Stack Developer",
			"academy",
			"/team/Academy_Full-Stack-Developer.jpg",
			"https://www.linkedin.com/in/geineldungao/",
		),
		member(
			"alexandre-nevero",
			"Alexandre Nevero",
			"Product Manager",
			"vocation",
			"/team/Vocation_Product-Manager.jpg",
			"https://www.linkedin.com/in/alexandre-andrei-nevero/",
		),
		member(
			"clarisse-salazar",
			"Clarisse Salazar",
			"Frontend Developer",
			"vocation",
			"/team/Vocation_Frontend-Developer.jpg",
			"https://www.linkedin.com/in/clarisse-jem-salazar/",
		),
		member(
			"jimuelle-patron",
			"Jimuelle Patron",
			"Backend Developer",
			"vocation",
			"/team/Vocation_Backend-Developer.jpg",
			"https://www.linkedin.com/in/jimuellepatron/",
		),
	],
};

const schools: [id: string, name: string, logo: string][] = [
	[
		"up",
		"University of the Philippines",
		"/schools/university-of-the-philippines.svg",
	],
	[
		"ateneo",
		"Ateneo de Manila University",
		"/schools/ateneo-de-manila-university.webp",
	],
	["dlsu", "De La Salle University", "/schools/de_la_salle_university.webp"],
	[
		"ust",
		"University of Santo Tomas",
		"/schools/university_of_santo_tomas.webp",
	],
	[
		"pup",
		"Polytechnic University of the Philippines",
		"/schools/polytechnic-university-of-the-philippines.webp",
	],
	["feu", "Far Eastern University", "/schools/far_eastern_university.webp"],
	["adamson", "Adamson University", "/schools/adamson_university.webp"],
	["umak", "University of Makati", "/schools/university-of-makati.webp"],
	["apc", "Asia Pacific College", "/schools/asia-pacific-college.webp"],
];

const stories: [name: string, role: string, quote: string, postUrl: string][] =
	[
		[
			"Clarisse",
			"Tech student leader · Tomorrow Fund scholar",
			"Knowing that an organization like BYC Ventures and iSkolar believes in my vision and potential fuels my drive to keep innovating, engineering, and giving back to our local tech community.",
			"https://www.linkedin.com/posts/clarisse-jem-salazar_bycventures-iskolar-tomorrowfund-activity-7466476500649701377-TUg5",
		],
		[
			"Jade Delovino",
			"BSIT, PUP · Tomorrow Fund scholar",
			"Shoutout to iSkolar for an incredibly smooth and straightforward application process. More than the financial backing, the trust behind this initiative motivates me to keep building, learning, and pushing forward.",
			"https://www.linkedin.com/posts/jade-delovino-8905b6373_iskolar-bycventures-share-7467173644046110720-e5ba/",
		],
		[
			"Angelo Laus",
			"BS Computer Science · Tomorrow Fund scholar",
			"Unlike traditional scholarships where you wait months and constantly follow up, this process was fast, professional, and transparent. The funding hit my account exactly when I needed it.",
			"https://www.linkedin.com/feed/update/urn:li:share:7466325865480605696",
		],
		[
			"Alexi",
			"BS Computer Science, Ateneo · Tomorrow Fund scholar",
			"the process was clear. the application was straightforward. the disbursement was fast. no endless follow-ups. no confusing steps. no feeling like you’re just waiting in the dark.",
			"https://www.linkedin.com/feed/update/urn:li:share:7466481381368594432",
		],
		[
			"Aurold John Sadullo",
			"BSIT, PUP · Tomorrow Fund scholar",
			"I also appreciate how simple and smooth the whole process was. From application to receiving the scholarship, everything was clear and easy to follow. It didn’t feel complicated or stressful, which I really liked.",
			"https://www.linkedin.com/feed/update/urn:li:ugcPost:7466462989563502592",
		],
		[
			"Sonya Lee",
			"BS Computer Science, NU Manila · Tomorrow Fund scholar",
			"What stood out to me about iSkolar was how simple, transparent, and accessible the entire experience was, from sign-up to application and disbursement.",
			"https://www.linkedin.com/feed/update/urn:li:share:7466447829515866112",
		],
		[
			"Lance Josh Corpuz",
			"Tech student · Tomorrow Fund scholar",
			"What I liked about iSkolar was how simple and clear the whole process was. The application was straightforward, the updates were easy to follow, and the experience felt smooth from start to finish.",
			"https://www.linkedin.com/feed/update/urn:li:share:7466496062808227841",
		],
	];

const press: [outlet: string, headline: string, href: string, image: string][] =
	[
		[
			"EdTech Innovation Hub",
			"iSkolar opens free platform for student research and prototypes in the Philippines",
			"https://www.edtechinnovationhub.com/news/iskolar-opens-free-platform-for-student-research-and-prototypes-in-the-philippines",
			"/press/etih.webp",
		],
		[
			"Mindanao Times",
			"iSkolar Academy launched, gives students free platform to showcase projects and theses to sponsors and employers",
			"https://www.mindanaotimes.com.ph/iskolar-academy-launched-gives-students-free-platform-to-showcase-projects-and-theses-to-sponsors-and-employers/",
			"/press/mindanao-times-academy.webp",
		],
		[
			"Newsbytes",
			"PH startup launches free platform for students to showcase projects, theses",
			"https://newsbytes.ph/2026/12/05/ph-startup-launches-free-platform-for-students-to-showcase-projects-theses/",
			"/press/newsbytes-academy.webp",
		],
		[
			"BitPinas",
			"iSkolar Powers BYC Ventures' Tomorrow Fund Pilot for NCR IT Students",
			"https://bitpinas.com/business/iskolar-byc-tomorrowfund/",
			"/press/bitpinas-tomorrowfund.webp",
		],
		[
			"BitPinas",
			"These Filipino Students Built an AI and Blockchain Scholarship Platform to Fix Education Funding",
			"https://bitpinas.com/ai/iskolar-ai-launched/",
			"/press/bitpinas-iskolar.webp",
		],
		[
			"BYC Ventures",
			"BYC Ventures and iSkolar Formalize Collaboration to Advance Verifiable Credential Infrastructure",
			"https://byc.ventures/news/byc-ventures-and-iskolar-formalize-collaboration-to-advance-verifiable-credential-infrastructure",
			"/press/byc-ventures-iskolar.webp",
		],
		[
			"Startup Machine",
			"How iSkolar.io Could Change the Way Filipinos Discover and Receive Scholarships",
			"https://startupmachine.substack.com/p/featured-submission-how-iskolario",
			"/press/startup-machine-iskolar.jpg",
		],
	];

const faqs: [question: string, answer: string][] = [
	[
		"What is iSkolar?",
		"iSkolar is a SEC registered EdTech company in the Philippines. We build six connected products that support students from senior high to their first job: PathFinder, Review, iSkolar, Academy, Vocation, and Verity.",
	],
	[
		"Which product is right for me?",
		"Choosing a college course? Start with PathFinder. Preparing for an entrance exam? Try Review. Need funding? Use iSkolar. Want to show your projects? Join Academy. Looking for an internship or a coach? Open Vocation. Need to share or check a diploma? Use Verity.",
	],
	[
		"Are the products free for students?",
		"Core features are free for students. Students never pay to apply for scholarships or publish projects. Some products offer optional paid extras, like full review courses, coaching sessions, or premium course reports.",
	],
	["Which products are available now?", "{{availability}}"],
	[
		"How do schools work with iSkolar?",
		"Registrars use Verity to issue tamper proof transcripts and diplomas that anyone can verify. Scholarship offices use iSkolar to monitor funded students. Email us to set up a pilot for your school.",
	],
	[
		"How is student data protected?",
		"Verity anchors only a SHA-256 fingerprint of each credential on the blockchain, never personal data, in line with the Data Privacy Act. The credential file itself stays under the school's control.",
	],
	[
		"How do I apply for a scholarship?",
		'Create a free iSkolar account, browse available scholarships, review the requirements, and tap "Apply Now." You fill out the form and upload any required documents directly in the app.',
	],
	[
		"How do I get started as a sponsor?",
		"Click 'Get Started' and choose the Sponsor role. Provide your organization or personal details, verify your identity, and you can start creating scholarship programs.",
	],
];

const home: HomeContent = {
	seo: { title: "iSkolar", description: SITE_DESCRIPTION, image: SHARE_IMAGE },
	hero: {
		headline: "Empowering Students",
		headlineSecondLine: "from Education to Career.",
		subheadline:
			"iSkolar helps Filipino students choose a course, get funded, build real work, and prove what they earned.",
		primaryButton: {
			visible: true,
			label: "Explore the path",
			href: "#products",
		},
		secondaryButton: { visible: true, label: "Get Started", href: "/login" },
	},
	schools: {
		heading: "Where our students come from",
		items: schools.map(([id, name, logo]) => ({
			id,
			visible: true,
			name,
			logo: { src: logo, alt: name },
		})),
	},
	trustedBy: { heading: "Trusted by" },
	products: { eyebrow: "Our products", heading: "One path, six products" },
	stories: {
		eyebrow: "Scholar stories",
		heading: "Real students, real funding",
		adBlockerNote: "Turn off your ad blocker to fully view posts when clicked.",
		items: stories.map(([name, role, quote, postUrl], index) => ({
			id: `story-${index + 1}`,
			visible: true,
			quote,
			name,
			role,
			postUrl,
		})),
	},
	ecosystem: {
		eyebrow: "Ecosystem",
		heading: "The people building this with us",
		knowMore: {
			visible: true,
			label: "Know more",
			href: "/about#partnerships",
		},
	},
	press: {
		eyebrow: "Spotlight",
		heading: "iSkolar in the press",
		items: press.map(([outlet, headline, href, image], index) => ({
			id: `press-${index + 1}`,
			visible: true,
			outlet,
			headline,
			image: { src: image, alt: `${outlet} coverage of iSkolar` },
			linkLabel: `Read on ${outlet}`,
			href,
		})),
	},
	getStarted: {
		eyebrow: "Get started",
		heading: "Start wherever you are on the path",
		description:
			"Students, sponsors, and schools can join iSkolar today, with more products opening along the way.",
		button: {
			href: "/login",
			labels: [
				"Get Started",
				"Be a scholar",
				"Be a sponsor",
				"Find Scholarships",
				"Create Programs",
			].map((text, index) => ({
				id: `label-${index + 1}`,
				visible: true,
				text,
			})),
		},
	},
	faq: {
		eyebrow: "Questions",
		heading: "Frequently asked questions",
		contactText: "Still have questions?",
		contactEmail: "hello@iskolar.io",
		items: faqs.map(([question, answer], index) => ({
			id: `faq-${index + 1}`,
			visible: true,
			question,
			answer,
		})),
	},
};

const about: AboutContent = {
	seo: {
		title: "iSkolar | About Us",
		description:
			"Learn about iSkolar's mission, vision, and the team building technology that supports Filipino students from senior high to their first job.",
		image: SHARE_IMAGE,
	},
	overview: {
		heading: "Company Overview",
		logo: { src: "/logo.png", alt: "iSkolar logo" },
		intro:
			"iSkolar is an edtech company that builds technology platforms and tools for the education sector, digitalizing and automating manual processes while bringing transparency and accountability to how educational programs are managed.",
		whoWeAre: {
			heading: "Who We Are",
			text: "We are a team of dreamers, builders, and students who have firsthand experience with the challenges of funding education. Guided by this understanding, we built a platform that brings students together with scholarship providers, institutions, and organizations committed to supporting the next generation of leaders.",
		},
		whatWeDo: {
			heading: "What We Do",
			text: "Our ecosystem provides students with a seamless interface to discover opportunities matched to their goals, while giving institutions efficient management systems and the tools to improve their operations.",
		},
	},
	missionVision: {
		heading: "Mission & Vision",
		vision: {
			heading: "Our Vision",
			text: "A world where every student's potential is recognized, accessible, and connected to the opportunities they deserve.",
		},
		mission: {
			heading: "Our Mission",
			text: "To build the unified platform that centralizes student talent, simplifies credential verification, and seamlessly connects ambitious learners with scholarships, grants, and career-defining opportunities.",
		},
	},
	sdgs: {
		heading: "Contributing to UN Sustainable Development Goals",
		intro: "iSkolar contributes directly to multiple SDGs, especially:",
		cards: [
			[
				"sdg4",
				"SDG 4: Quality Education",
				"Central goal: expanding access to scholarships and digitalizing access to education funding",
			],
			[
				"sdg10",
				"SDG 10: Reduced Inequalities",
				"Enables fair access to scholarships regardless of background or location",
			],
			[
				"sdg9",
				"SDG 9: Innovation and Infrastructure",
				"Provides a digital ecosystem for scholarship management and application",
			],
			[
				"sdg17",
				"SDG 17: Partnerships for the Goals",
				"Collaborates with schools, government, NGOs, and corporate sponsors",
			],
		].map(([id, title, description]) => ({
			id,
			visible: true,
			image: { src: `/sdg/${id}.png`, alt: title },
			title,
			description,
		})),
	},
	partners: {
		heading: "iSkolar Partner Ecosystem",
		intro:
			"Strategic incubation partners that back how we build, and communities that help us reach the students who need it.",
	},
	team: {
		heading: "Meet Our Team",
		intro: "The dreamers and builders behind iSkolar.",
		productTeamsHeading: "Product Teams",
		productTeamsIntro: "The people building each iSkolar product.",
	},
};

const social = (
	icon: SocialsContent["items"][number]["icon"],
	name: string,
	href: string,
	cta: string,
	kind: "profile" | "community" = "profile",
) => ({
	id: icon,
	visible: true,
	icon,
	name,
	href,
	cta,
	kind,
	inFooter: kind === "profile",
});

const socials: SocialsContent = {
	seo: {
		title: "iSkolar | Social Media and Community",
		description:
			"Follow iSkolar on Facebook, Instagram, LinkedIn, X, Threads, and Substack, or join our community of students and scholars.",
		image: SHARE_IMAGE,
	},
	heading: "Socials",
	// The Facebook group goes last, after the accounts people can follow.
	items: [
		social(
			"facebook",
			"Facebook",
			"https://www.facebook.com/iskolar.io/",
			"Follow the page",
		),
		social(
			"instagram",
			"Instagram",
			"https://www.instagram.com/iskolar_web3",
			"Follow on Instagram",
		),
		social(
			"linkedin",
			"LinkedIn",
			"https://www.linkedin.com/company/iskolarweb3/",
			"Follow on LinkedIn",
		),
		social("x", "X", "https://x.com/iskolarweb3", "Follow on X"),
		social(
			"threads",
			"Threads",
			"https://www.threads.com/@iskolar_web3",
			"Follow on Threads",
		),
		social(
			"substack",
			"Substack",
			"https://substack.com/@iskolarofficial",
			"Read on Substack",
		),
		social(
			"community",
			"Facebook Community",
			"https://www.facebook.com/groups/1335360015313855/",
			"Join the group",
			"community",
		),
	],
};

const productsPage: ProductsPageContent = {
	seo: {
		title: "iSkolar | Products for Filipino Students",
		description:
			"Explore PathFinder, Review, iSkolar, Academy, Vocation, and Verity, the iSkolar products that support Filipino students from senior high to their first job.",
		image: SHARE_IMAGE,
	},
	heroHeading: "Explore the whole iceberg",
	heroDescription:
		"Six products for every step of a student's journey, from choosing a course to proving a diploma.",
	scrollPrompt: "Scroll to dive",
	closingHeading: "Six products, one path",
	closingDescription:
		"From choosing a course to proving a diploma, start with the step you are on today.",
	closingButton: { visible: true, label: "Get started", href: "/register" },
	backToTopLabel: "Back to the surface",
};

const teamProfile: TeamProfileContent = {
	titleTemplate: "{name}, {role} at iSkolar",
	fallbackImage: SHARE_IMAGE,
	backLinkLabel: "Meet the whole team",
	backLinkHref: "/about#team",
	relatedHeading: "More from {team}",
};

export const CMS_SEED: CmsContent = {
	site,
	products,
	partners,
	team,
	home,
	about,
	socials,
	productsPage,
	teamProfile,
	privacy: PRIVACY_SEED,
	terms: TERMS_SEED,
};
