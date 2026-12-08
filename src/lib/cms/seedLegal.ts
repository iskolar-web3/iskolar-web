// Seed copy of the Privacy Policy and Terms, extracted from the pages they
// replaced. Generated once; the CMS is the source of truth after seeding.
import type { LegalContent } from "./schema";

export const PRIVACY_SEED: LegalContent = {
	seo: {
		title: "iSkolar | Privacy Policy",
		description:
			"How iSkolar collects, uses, shares, and protects your personal data, in line with the Data Privacy Act of 2012 (RA 10173).",
		image: {
			src: "/preview.jpg",
			alt: "iSkolar, Funding Education With Integrity",
		},
	},
	title: "Privacy Policy",
	intro:
		'Welcome to iSkolar ("we," "us," or "our"). We are committed to protecting your personal data. This Privacy Policy explains how we collect, use, share, and protect your information when you use the iSkolar platform (web application and related services). This policy is drafted in compliance with the Data Privacy Act of 2012 (RA 10173) of the Philippines.',
	lastUpdated: "2026-06-07",
	sections: [
		{
			id: "s1",
			visible: true,
			heading: "Information We Collect",
			body: "We collect the following types of data to facilitate scholarship matching, application management, identity verification, and disbursement:",
			subsections: [
				{
					id: "s1-1",
					visible: true,
					heading: "Personal Information",
					body: "- Students: full name (first, middle, last), gender, date of birth, civil status, nationality, contact number, email address, residential and birth-place address (region, province, city, barangay), profile image, and educational details such as school, course, year level, student ID number, and expected graduation date.\n- Individual Sponsors: full name, email address, date of birth, gender, nationality, and employment or source-of-income details.\n- Organization & Government Sponsors: organization or agency name and type, industry sector, registration number, Tax Identification Number (TIN), date of incorporation, country of registration, and authorized representative details.",
				},
				{
					id: "s1-2",
					visible: true,
					heading: "Identity Verification Data",
					body: "- iSkolar uses Didit, a third-party identity verification (KYC) provider, to confirm the identity of students and individual sponsors. See Section 4 for how this works.\n- When you start verification, we transmit your name and date of birth to Didit to pre-fill the verification session. The government-issued ID, selfie, and liveness check that Didit requires are submitted by you directly to Didit and are collected and processed on Didit's systems — not by iSkolar.\n- iSkolar receives and stores only the verification outcome (pending, verified, rejected, or expired), a Didit session reference, the verification timestamp, and any rejection remarks. We do **not** store your ID document images or biometric data.",
				},
				{
					id: "s1-3",
					visible: true,
					heading: "Sensitive Personal Information & Documents",
					body: "- To assess scholarship eligibility, students may upload documents such as Certificates of Registration (COR), Report of Grades (ROG), School IDs, Barangay Certificates, and household income information, along with answers to a sponsor's custom application form.\n- Payment Details. For scholarship disbursement, students may provide payment method details such as the account holder name and account number, and parties may upload proof-of-disbursement documents.\n- Academic Credentials. Where enabled, verified academic credentials and their metadata may be stored and issued through decentralized storage (IPFS) and the Lumen credential service (see Section 3).\n- Account Credentials. We store your password in a hashed format (using bcrypt) for security. We never see your actual password. If you sign in with a Lumen wallet, we store your public wallet address.\n- Usage Data. Information on how you use the platform, such as scholarship search history, application status tracking, login activity, and request logs (including timestamps and IP address) used for security and abuse prevention.",
				},
			],
		},
		{
			id: "s2",
			visible: true,
			heading: "How We Use Your Information",
			body: "We use your data for the following purposes:\n\n- For Students: to create your profile, match you with scholarships, submit your applications to Sponsors, and process disbursements.\n- For Sponsors: to set up your account, verify identity or organization legitimacy, and allow you to review and select applicants.\n- Identity Verification: to confirm that users are who they claim to be and to reduce fraud, via Didit (see Section 4).\n- For Admins: to monitor platform usage, generate reports, review verifications and credentials, and prevent fraud.\n- System Operations: to authenticate users (login, JWT sessions, and OTP/email verification), reset passwords, send transactional notifications, and display application status updates.",
			subsections: [],
		},
		{
			id: "s3",
			visible: true,
			heading: "Data Sharing and Third-Party Service Providers",
			body: 'We do not sell your personal data. We share information only as described below:\n\n- With Sponsors. When a student applies for a scholarship ("Apply Now"), their profile, application-form answers, and uploaded documents are shared directly with the specific Sponsor of that scholarship for evaluation.\n- Didit — identity verification (KYC). Processes the identity data and documents you submit during verification.\n- Microsoft Azure (Blob Storage) — secure cloud hosting and storage of uploaded files (profile images, scholarship images, application documents, and disbursement proofs), together with our PostgreSQL database.\n- Google (Gmail API) — sending transactional emails such as email verification and password-reset messages.\n- Lumen Wallet API and IPFS (via Pinata) — where the credential and wallet features are enabled, used to store academic credential files/metadata and to support wallet-based sign-in.\n- Google Generative AI (Gemini) — where the document-assist and applicant-ranking features are enabled, used to extract text from submitted application documents to assist Sponsors in reviewing applicants.\n- Legal Requirements. We may disclose your information if required by Philippine law or a valid court order.',
			subsections: [],
		},
		{
			id: "s4",
			visible: true,
			heading: "Identity Verification via Didit",
			body: "To help keep the platform trustworthy, students and individual sponsors may be required to complete identity verification (KYC) through Didit before accessing certain features (for example, creating a scholarship). How it works:\n\n- We create a verification session with Didit and pass along your name and date of birth to pre-fill the session.\n- You are redirected to Didit to complete verification, which typically includes presenting a government-issued ID and a selfie/liveness check. This information is provided by you directly to Didit and is governed by Didit's own privacy policy.\n- Didit returns only a verification decision to iSkolar. We store the resulting status (pending, verified, rejected, or expired), a session reference, timestamps, and — if rejected — a reason. We do not receive or store your ID images or biometric data.\n- If a verification is rejected, a short cooldown period may apply before you can try again. A verification badge may be shown on your profile to indicate that your identity has been verified.",
			subsections: [],
		},
		{
			id: "s5",
			visible: true,
			heading: "Data Storage and Security",
			body: "Your data is stored in a PostgreSQL database and on cloud storage (Microsoft Azure). We use industry-standard measures to protect it, including password hashing (bcrypt), encrypted connections (HTTPS) in production, signed session tokens (JWT), rate limiting, and signature-verified webhooks for third-party callbacks. However, no method of transmission or storage is 100% secure, and while we strive to protect your data, we cannot guarantee absolute security.",
			subsections: [],
		},
		{
			id: "s6",
			visible: true,
			heading: "Cookies and Local Storage",
			body: "- We use cookies to store authentication tokens that keep you signed in and secure your session.\n- We use your browser's local storage for convenience features such as saving scholarship form drafts, remembering dismissed notices, and caching credential metadata. You can clear this at any time through your browser settings.",
			subsections: [],
		},
		{
			id: "s7",
			visible: true,
			heading: "Retention of Data",
			body: "- We retain your personal data only as long as necessary to provide the iSkolar services or as required by law.\n- Deactivation. If an Admin deactivates a user, the data is restricted but not immediately permanently deleted to allow for reactivation if needed.",
			subsections: [],
		},
		{
			id: "s8",
			visible: true,
			heading: "Your Rights (Data Privacy Act) Under RA 10173",
			body: "You have the right to:\n\n- Know what data we collect and how it is used.\n- Request a copy of your personal data.\n- Correct any inaccurate data (e.g., editing your profile).\n- Request the deletion of your account and data (subject to administrative policies).\n- Be indemnified for damages due to inaccurate, incomplete, outdated, false, unlawfully obtained, or unauthorized use of personal data.",
			subsections: [],
		},
	],
	contactHeading: "Contact Us",
	contactText:
		"If you have questions about this Privacy Policy or wish to exercise your privacy rights, please contact us at:",
	contactEmail: "hello@iskolar.io",
	backLinkLabel: "Back",
};

export const TERMS_SEED: LegalContent = {
	seo: {
		title: "iSkolar | Terms and Conditions",
		description:
			"The terms that apply when you use iSkolar, including accounts, roles, identity verification, and acceptable use of the platform.",
		image: {
			src: "/preview.jpg",
			alt: "iSkolar, Funding Education With Integrity",
		},
	},
	title: "Terms and Conditions",
	intro:
		"Acceptance of Terms. By accessing or using the iSkolar platform (web application and related services), you agree to be bound by these Terms and Conditions. If you do not agree, please do not use the platform.",
	lastUpdated: "2026-06-07",
	sections: [
		{
			id: "s1",
			visible: true,
			heading: "User Accounts",
			body: "- Registration. You must provide accurate, current, and complete information during registration (Email, Name, Organization details).\n- Security. You are responsible for maintaining the confidentiality of your login credentials. You agree not to share your password, OTP, or wallet keys with others.\n- Eligibility. You must be a bona fide student or a legitimate representative of a scholarship-providing organization. Certain features may require you to complete identity verification (see Section 3).",
			subsections: [],
		},
		{
			id: "s2",
			visible: true,
			heading: "User Roles and Responsibilities",
			body: "- Students: You agree to submit authentic documents (grades, IDs, etc.). You may only submit one application per scholarship. Falsification of documents may result in a permanent ban.\n- Sponsors: You agree to post only legitimate scholarship programs. You must not use applicant data for any purpose other than evaluating scholarship eligibility. You are responsible for fulfilling the financial obligations of the scholarships you post. iSkolar is not the funding provider.",
			subsections: [],
		},
		{
			id: "s3",
			visible: true,
			heading: "Identity Verification",
			body: "- To reduce fraud, iSkolar uses Didit, a third-party identity verification provider. Students and individual sponsors may be required to complete identity verification before using certain features, such as creating a scholarship.\n- During verification you will be redirected to Didit and may be asked to present a government-issued ID and a selfie/liveness check. You agree to provide genuine, accurate identity information. Your use of Didit is also subject to Didit's own terms and privacy policy.\n- iSkolar receives only the verification result (verified, rejected, pending, or expired) and does not store your ID images or biometric data. Submitting forged or fraudulent identity documents may result in suspension or a permanent ban. Repeated failed attempts may be subject to a temporary cooldown.",
			subsections: [],
		},
		{
			id: "s4",
			visible: true,
			heading: "Acceptable Use",
			body: "You agree not to:\n\n- Post false, misleading, or fraudulent scholarship listings.\n- Upload content that is offensive, illegal, or violates the rights of others.\n- Attempt to hack, reverse engineer, or disrupt the iSkolar system.",
			subsections: [],
		},
		{
			id: "s5",
			visible: true,
			heading: "Platform Role and Disclaimers",
			body: "We provide the platform to connect Students and Sponsors. We are not a scholarship provider (unless explicitly stated) and we do not guarantee that a student will receive a scholarship. iSkolar is not liable for any Sponsor failing to disburse funds to a selected scholar. While we allow Admins to flag and remove suspicious posts, we do not guarantee the accuracy of every listing.",
			subsections: [],
		},
		{
			id: "s6",
			visible: true,
			heading: "Account Termination",
			body: "Admin Rights. iSkolar Administrators reserve the right to suspend, deactivate, or delete your account if you violate these Terms, particularly regarding fraudulent posts or fake applications. Deactivated accounts are restricted from logging in.",
			subsections: [],
		},
		{
			id: "s7",
			visible: true,
			heading: "Intellectual Property",
			body: 'The design, source code, and "iSkolar" branding are the property of the University of Makati / Project Team (Group 5). You retain ownership of the documents and images you upload, but you grant iSkolar a license to display and process them for the purpose of the app\'s services.',
			subsections: [],
		},
		{
			id: "s8",
			visible: true,
			heading: "Limitation of Liability",
			body: "To the fullest extent permitted by law, iSkolar and its developers shall not be liable for any indirect, incidental, or consequential damages arising from your use of the app, including but not limited to loss of data or loss of scholarship opportunities.",
			subsections: [],
		},
		{
			id: "s9",
			visible: true,
			heading: "Governing Law",
			body: "These Terms are governed by the laws of the Republic of the Philippines. Any disputes shall be resolved in the courts of Makati City.",
			subsections: [],
		},
		{
			id: "s10",
			visible: true,
			heading: "Changes to Terms",
			body: "We reserve the right to modify these Terms at any time. Continued use of the app after changes constitutes acceptance of the new Terms.",
			subsections: [],
		},
	],
	contactHeading: "Contact Us",
	contactText:
		"If you have questions about these Terms and Conditions, please contact us at:",
	contactEmail: "hello@iskolar.io",
	backLinkLabel: "Back",
};
