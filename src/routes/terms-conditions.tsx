import { createFileRoute, redirect } from "@tanstack/react-router";
import type { JSX } from "react";
import { LegalDocument } from "@/components/LegalDocument";
import {
	currentSiteContentQueryOptions,
	useSiteContent,
} from "@/lib/cms/queries";
import { UserRole } from "@/lib/user/model";

export const Route = createFileRoute("/terms-conditions")({
	component: TermsConditionsPage,
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(currentSiteContentQueryOptions()),
	beforeLoad: async ({ context }) => {
		let currentUser = context.auth.user;

		if (!currentUser) {
			const ses = await context.auth.getSession();
			if (!ses) return;
			currentUser = ses.user;
		}

		switch (currentUser.role?.code) {
			// Admins stay, so they can preview draft website content here.
			case UserRole.Admin:
				return;
			case UserRole.Student:
				throw redirect({ to: "/home" });
			case UserRole.Sponsor:
				throw redirect({ to: "/scholarships" });
			default:
				throw redirect({ to: "/role-selection" });
		}
	},
});

function TermsConditionsPage(): JSX.Element {
	const { terms } = useSiteContent();
	return <LegalDocument document={terms} canonicalPath="/terms-conditions" />;
}
