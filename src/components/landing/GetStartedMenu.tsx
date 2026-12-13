import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import {
	type MouseEvent,
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
} from "react";
import { liveProducts } from "@/lib/cms/derive";
import { useSiteContent } from "@/lib/cms/queries";

export type GetStartedTriggerProps = {
	href: string;
	onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
	"aria-haspopup": "menu";
	"aria-expanded": boolean;
	"aria-controls": string;
};

type Props = {
	/** Where the button itself goes when no product is picked. */
	href: string;
	/** Renders the button. Spread `props` onto the anchor. */
	children: (props: GetStartedTriggerProps) => React.ReactNode;
	/** Which way the menu opens. Defaults to below the button. */
	side?: "down" | "up";
	align?: "start" | "center" | "end";
	/** Lists the products in flow below the button instead of floating over the page. */
	inline?: boolean;
	className?: string;
};

const alignClass = {
	start: "left-0",
	center: "left-1/2 -translate-x-1/2",
	end: "right-0",
} as const;

/**
 * Wraps a "Get Started" button. Hovering (or focusing) it lists the live
 * products, and picking one sends the visitor to that product. Clicking the
 * button itself still goes to `href`. On touch screens the first tap opens the
 * list, since there is no hover.
 */
export function GetStartedMenu({
	href,
	children,
	side = "down",
	align = "center",
	inline = false,
	className = "relative inline-block",
}: Props) {
	const content = useSiteContent();
	const reduce = useReducedMotion();
	const menuId = useId();
	const rootRef = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false);

	const products = useMemo(
		() =>
			liveProducts(content)
				.filter((product) => product.visible)
				.map((product) => ({
					id: product.id,
					name: product.name,
					stage: product.stage,
					href: product.button.href || `/#${product.id}`,
				})),
		[content],
	);

	// Tapping outside closes the list on touch screens.
	useEffect(() => {
		if (!open) return;
		const onPointerDown = (event: PointerEvent) => {
			if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
		};
		document.addEventListener("pointerdown", onPointerDown);
		return () => document.removeEventListener("pointerdown", onPointerDown);
	}, [open]);

	const triggerProps: GetStartedTriggerProps = {
		href,
		onClick: (event) => {
			const touchOnly = window.matchMedia("(hover: none)").matches;
			if (touchOnly && products.length > 0 && !open) {
				event.preventDefault();
				setOpen(true);
			}
		},
		"aria-haspopup": "menu",
		"aria-expanded": open,
		"aria-controls": menuId,
	};

	const list = (
		<div
			id={menuId}
			role="menu"
			className="rounded-2xl border border-secondary/15 bg-card/95 p-1.5 text-left shadow-[0_20px_50px_-24px_rgba(58,82,166,0.5)] backdrop-blur-xl"
		>
			{products.map((product) => (
				<a
					key={product.id}
					href={product.href}
					role="menuitem"
					className="group/item flex items-center justify-between gap-6 whitespace-nowrap rounded-xl px-3 py-2 text-sm text-secondary outline-none transition-colors hover:bg-secondary/[0.07] focus-visible:bg-secondary/[0.07]"
				>
					<span>
						{product.name}
						<span className="ml-2 text-xs text-secondary/55">
							{product.stage}
						</span>
					</span>
					<ArrowUpRight
						aria-hidden
						className="h-3.5 w-3.5 shrink-0 text-secondary/40 transition-transform group-hover/item:-translate-y-0.5 group-hover/item:translate-x-0.5 motion-reduce:transition-none"
						strokeWidth={1.75}
					/>
				</a>
			))}
		</div>
	);

	const motionProps = {
		initial: reduce ? { opacity: 1 } : { opacity: 0, y: side === "down" ? -6 : 6 },
		animate: { opacity: 1, y: 0 },
		exit: reduce ? { opacity: 0 } : { opacity: 0, y: side === "down" ? -6 : 6 },
		transition: { duration: 0.18, ease: "easeOut" as const },
	};

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: hover and focus wrapper, the interactive elements are the anchors inside
		<div
			ref={rootRef}
			className={className}
			onMouseEnter={() => setOpen(true)}
			onMouseLeave={() => setOpen(false)}
			onFocus={() => setOpen(true)}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
					setOpen(false);
				}
			}}
			onKeyDown={(event) => {
				if (event.key === "Escape") setOpen(false);
			}}
		>
			{children(triggerProps)}
			{products.length > 0 && (
				<AnimatePresence>
					{open &&
						(inline ? (
							<motion.div key="menu" className="mt-2" {...motionProps}>
								{list}
							</motion.div>
						) : (
							// The padding (not a margin) bridges the gap, so moving the
							// pointer from the button to the list never closes it.
							<div
								key="menu"
								className={`absolute z-50 min-w-56 ${alignClass[align]} ${
									side === "down" ? "top-full pt-2" : "bottom-full pb-2"
								}`}
							>
								<motion.div {...motionProps}>{list}</motion.div>
							</div>
						))}
				</AnimatePresence>
			)}
		</div>
	);
}
