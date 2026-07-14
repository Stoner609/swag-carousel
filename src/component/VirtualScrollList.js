import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import styled from "styled-components";

const demoImages = [
	{ title: "Mountain sunrise", image: "/images/mountain.jpg" },
	{ title: "City at blue hour", image: "/images/city.jpg" },
	{ title: "Forest waterfall", image: "/images/forest.jpg" },
	{ title: "Ocean wave", image: "/images/ocean.jpg" },
	{ title: "Desert expedition", image: "/images/desert.jpg" },
	{ title: "Alpine lake", image: "/images/alpine-lake.png" },
	{ title: "Green river valley", image: "/images/green-valley.png" },
	{ title: "Red sandstone canyon", image: "/images/red-canyon.png" },
	{ title: "Coastal lighthouse", image: "/images/coastal-lighthouse.png" },
	{ title: "Lavender field", image: "/images/lavender-field.png" },
	{ title: "Autumn forest path", image: "/images/autumn-path.png" },
	{ title: "Winter cabin", image: "/images/winter-cabin.png" },
];

const initialDemoRows = 36;
const loadBatchSize = 24;
const maximumDemoRows = 10000;
const loadMoreThreshold = 900;

const clamp = (value, minimum, maximum) =>
	Math.min(Math.max(value, minimum), maximum);

function createDemoRow(index) {
	const source = demoImages[index % demoImages.length];

	return {
		id: `virtual-row-${index + 1}`,
		image: source.image,
		subtitle: `Loaded item ${index + 1}`,
		title: `${source.title} #${index + 1}`,
	};
}

function createDemoRows(count) {
	return Array.from({ length: count }, (_, index) => createDemoRow(index));
}

function getVirtualRange({
	itemCount,
	overscan,
	rowHeight,
	viewportBottom,
	viewportTop,
}) {
	if (itemCount === 0) {
		return {
			endIndex: 0,
			offsetY: 0,
			renderedCount: 0,
			startIndex: 0,
			totalHeight: 0,
		};
	}

	const totalHeight = itemCount * rowHeight;
	const visibleStartIndex = Math.floor(viewportTop / rowHeight);
	const visibleEndIndex = Math.ceil(viewportBottom / rowHeight);
	const startIndex = clamp(visibleStartIndex - overscan, 0, itemCount);
	const endIndex = clamp(visibleEndIndex + overscan, startIndex, itemCount);

	return {
		endIndex,
		offsetY: startIndex * rowHeight,
		renderedCount: endIndex - startIndex,
		startIndex,
		totalHeight,
	};
}

function defaultGetRowKey(row, index) {
	return row.id ?? index;
}

function DefaultRow({ row }) {
	return (
		<RowCard>
			<RowImage alt={row.title} draggable="false" src={row.image} />
			<RowContent>
				<RowTitle>{row.title}</RowTitle>
				<RowSubtitle>{row.subtitle}</RowSubtitle>
			</RowContent>
		</RowCard>
	);
}

export function VirtualScrollList({
	ariaLabel = "Infinite virtual scroll list",
	getRowKey = defaultGetRowKey,
	hasMore = false,
	isLoadingMore = false,
	items = [],
	onLoadMore,
	overscan = 8,
	renderRow,
	rowHeight = 128,
}) {
	const listRef = useRef(null);
	const frameId = useRef(null);
	const [listTop, setListTop] = useState(0);
	const [scrollY, setScrollY] = useState(() => window.scrollY);
	const [viewportHeight, setViewportHeight] = useState(() => window.innerHeight);

	const updateMetrics = useCallback(() => {
		const node = listRef.current;
		if (!node) return;

		const rect = node.getBoundingClientRect();
		console.log(rect)
		console.log(window.scrollY)
		const nextListTop = rect.top + window.scrollY;
		const nextScrollY = window.scrollY;
		const nextViewportHeight = window.innerHeight;

		setListTop((currentTop) =>
			currentTop === nextListTop ? currentTop : nextListTop
		);
		setScrollY((currentScrollY) =>
			currentScrollY === nextScrollY ? currentScrollY : nextScrollY
		);
		setViewportHeight((currentHeight) =>
			currentHeight === nextViewportHeight
				? currentHeight
				: nextViewportHeight
		);
	}, []);

	const scheduleMetricsUpdate = useCallback(() => {
		cancelAnimationFrame(frameId.current);
		frameId.current = requestAnimationFrame(updateMetrics);
	}, [updateMetrics]);

	useLayoutEffect(() => {
		updateMetrics();

		window.addEventListener("scroll", scheduleMetricsUpdate, { passive: true });
		window.addEventListener("resize", scheduleMetricsUpdate);

		const observer =
			typeof ResizeObserver === "undefined"
				? null
				: new ResizeObserver(scheduleMetricsUpdate);

		if (observer && listRef.current) {
			observer.observe(listRef.current);
		}

		return () => {
			cancelAnimationFrame(frameId.current);
			window.removeEventListener("scroll", scheduleMetricsUpdate);
			window.removeEventListener("resize", scheduleMetricsUpdate);
			observer?.disconnect();
		};
	}, [scheduleMetricsUpdate, updateMetrics]);

	const viewportTop = clamp(
		scrollY - listTop,
		0,
		items.length * rowHeight
	);
	const viewportBottom = clamp(
		scrollY + viewportHeight - listTop,
		0,
		items.length * rowHeight
	);
	console.log(viewportTop)
	console.log(viewportBottom)

	const virtualRange = useMemo(
		() =>
			getVirtualRange({
				itemCount: items.length,
				overscan,
				rowHeight,
				viewportBottom,
				viewportTop,
			}),
		[items.length, overscan, rowHeight, viewportBottom, viewportTop]
	);

	const visibleRows = useMemo(
		() => items.slice(virtualRange.startIndex, virtualRange.endIndex),
		[items, virtualRange.endIndex, virtualRange.startIndex]
	);

	useEffect(() => {
		if (!hasMore || isLoadingMore || !onLoadMore) return;
		if (viewportBottom + loadMoreThreshold < virtualRange.totalHeight) return;

		onLoadMore();
	}, [
		hasMore,
		isLoadingMore,
		onLoadMore,
		viewportBottom,
		virtualRange.totalHeight,
	]);

	return (
		<VirtualListShell ref={listRef}>
			<VirtualHeader>
				<DemoTitle>Infinite virtual scroll</DemoTitle>
				<VirtualMeta>
					資料集：{items.length} 筆／目前渲染：{virtualRange.renderedCount} 筆
				</VirtualMeta>
			</VirtualHeader>
			<VirtualSpacer
				$totalHeight={virtualRange.totalHeight}
				aria-label={ariaLabel}
				role="list"
			>
				<VirtualRows
					style={{
						transform: `translate3d(0, ${virtualRange.offsetY}px, 0)`,
					}}
				>
					{visibleRows.map((row, index) => {
						const rowIndex = virtualRange.startIndex + index;

						return (
							<VirtualRow
								aria-posinset={rowIndex + 1}
								aria-setsize={hasMore ? undefined : items.length}
								$rowHeight={rowHeight}
								key={getRowKey(row, rowIndex)}
								role="listitem"
							>
								{renderRow ? (
									renderRow({ index: rowIndex, row })
								) : (
									<DefaultRow row={row} />
								)}
							</VirtualRow>
						);
					})}
				</VirtualRows>
			</VirtualSpacer>
			<LoadState aria-live="polite">
				{hasMore ? "Loading more rows..." : "All rows loaded"}
			</LoadState>
		</VirtualListShell>
	);
}

function VirtualScrollListDemo() {
	const [loadedCount, setLoadedCount] = useState(initialDemoRows);
	console.log(loadedCount)
	const rows = useMemo(() => createDemoRows(loadedCount), [loadedCount]);
	console.log(rows)
	const hasMore = loadedCount < maximumDemoRows;

	const loadMore = useCallback(() => {
		setLoadedCount((currentCount) =>
			Math.min(currentCount + loadBatchSize, maximumDemoRows)
		);
	}, []);

	return (
		<DemoSection>
			<VirtualScrollList
				hasMore={hasMore}
				items={rows}
				onLoadMore={loadMore}
			/>
		</DemoSection>
	);
}

const DemoSection = styled.section`
	width: min(100%, 960px);
	margin: 24px auto;
	padding: 0 16px;
`;

const VirtualListShell = styled.section`
	width: 100%;
`;

const VirtualHeader = styled.div`
	position: sticky;
	top: 0;
	z-index: 1;
	display: flex;
	align-items: baseline;
	justify-content: space-between;
	gap: 16px;
	padding: 12px 0;
	background: #fff;
	border-bottom: 1px solid #e2e8f0;
`;

const DemoTitle = styled.h3`
	margin: 0;
	color: #0f172a;
	font-size: 1.25rem;
	line-height: 1.2;
	text-align: left;
`;

const VirtualMeta = styled.p`
	margin: 0;
	color: #475569;
	font-size: 0.875rem;
	white-space: nowrap;
`;

const VirtualSpacer = styled.div`
	position: relative;
	height: ${({ $totalHeight }) => $totalHeight}px;
	min-height: 1px;
`;

const VirtualRows = styled.div`
	position: absolute;
	top: 0;
	left: 0;
	width: 100%;
	will-change: transform;
`;

const VirtualRow = styled.div`
	box-sizing: border-box;
	height: ${({ $rowHeight }) => $rowHeight}px;
	padding: 8px 0;
`;

const RowCard = styled.article`
	display: flex;
	align-items: center;
	height: 100%;
	overflow: hidden;
	border: 1px solid #d7dee8;
	border-radius: 8px;
	background: #fff;
	box-shadow: 0 1px 2px rgb(15 23 42 / 8%);
`;

const RowImage = styled.img`
	width: 148px;
	height: 100%;
	flex: none;
	object-fit: cover;
	pointer-events: none;
`;

const RowContent = styled.div`
	min-width: 0;
	padding: 0 16px;
	text-align: left;
`;

const RowTitle = styled.div`
	overflow: hidden;
	color: #0f172a;
	font-size: 1rem;
	font-weight: 700;
	line-height: 1.25;
	text-overflow: ellipsis;
	white-space: nowrap;
`;

const RowSubtitle = styled.div`
	margin-top: 6px;
	color: #64748b;
	font-size: 0.875rem;
	line-height: 1.25;
`;

const LoadState = styled.p`
	margin: 16px 0 32px;
	color: #64748b;
	font-size: 0.875rem;
	text-align: center;
`;

export default VirtualScrollListDemo;
