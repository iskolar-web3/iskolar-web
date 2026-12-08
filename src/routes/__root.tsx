import type { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import type { JSX } from "react";
import type { AuthContextValue } from "@/auth";
import { Toaster } from "@/components/Toast";
import { NotFoundPage } from "@/components/NotFound";
import { PreviewBanner } from "@/components/PreviewBanner";
import { SiteChat } from "@/components/SiteChat";

type RouterContext = {
	queryClient: QueryClient;
	auth: AuthContextValue;
};

export const Route = createRootRouteWithContext<RouterContext>()({
	component: RouteComponent,
	notFoundComponent: NotFoundPage,
});

function RouteComponent(): JSX.Element {
	return (
		<>
			<Outlet />
			<Toaster />
			<SiteChat />
			<PreviewBanner />
			{import.meta.env.DEV && <ReactQueryDevtools />}
		</>
	);
}
