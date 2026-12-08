import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { safePreviewPath, setPreviewMode } from "@/lib/cms/preview";
import { cmsKeys } from "@/lib/cms/queries";
import { UserRole } from "@/lib/user/model";

// Entry point for previewing draft website content: /cms-preview?to=/about
// turns preview on for this tab, then opens the page. Admins only.
export const Route = createFileRoute("/cms-preview")({
	validateSearch: z.object({ to: z.string().optional() }),
	beforeLoad: async ({ context, search }) => {
		let currentUser = context.auth.user;
		if (!currentUser) {
			const ses = await context.auth.getSession();
			if (!ses) throw redirect({ to: "/login" });
			currentUser = ses.user;
		}
		if (currentUser.role?.code !== UserRole.Admin) {
			throw redirect({ to: "/" });
		}

		setPreviewMode(true);
		await context.queryClient.invalidateQueries({ queryKey: cmsKeys.all });
		throw redirect({ href: safePreviewPath(search.to) });
	},
});
