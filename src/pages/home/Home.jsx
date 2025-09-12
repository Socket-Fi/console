import Hero from "../../components/Hero";
import QuestBanner from "../../components/QuestBanner";
import Stats1 from "../../components/Stats1";

export default function Home({ appStats }) {
	return (
		<div className="min-h-screen">
			<Hero />
			<Stats1 appStats={appStats} />
			<QuestBanner />
		</div>
	);
}
