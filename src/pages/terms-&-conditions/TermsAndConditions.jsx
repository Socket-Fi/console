import { useNavigate } from "react-router-dom";

function TermsAndConditions() {
	const navigate = useNavigate();
	return (
		<div className="min-h-screen">
			<section className="py-12 sm:py-16 lg:py-24">
				<div className="px-4 mx-auto max-w-7xl sm:px-6 lg:px-8">
					<button
						onClick={() => navigate(-1)}
						className="flex cursor-pointer items-center gap-2 mb-6"
					>
						<img src="/CaretCircleLeft.svg" alt="" />
						<span className="text-[18px] text-[#4B5563] font-normal">Back</span>
					</button>

					<div className="text-[#161616] mb-[24px] md:mb-[43px]">
						<h2 className="text-[24px] font-bold md:text-[40px]">
							Terms & Conditions
						</h2>
						<p className="font-light md:text-[24px] text-[#4B5563] text-[18px]">
							Last updated September 12, 2025
						</p>
					</div>

					<div className="text-[#374151] md:text-[18px] space-y-6 text-justify">
						<p>
							Lorem ipsum dolor sit amet consectetur adipisicing elit.
							Similique, aspernatur error. Asperiores sit, deleniti possimus quo
							a ad quasi consectetur quam error maxime expedita doloribus. Optio
							porro nam dolores nulla! Lorem ipsum dolor sit, amet consectetur
							adipisicing elit. Cumque molestias, impedit eos, quisquam tempora
							beatae neque ducimus, placeat temporibus sit omnis. Velit in
							mollitia cumque soluta ex. Assumenda, amet pariatur.
						</p>

						<p>
							Lorem ipsum dolor sit amet consectetur adipisicing elit. Id modi
							accusamus beatae, aspernatur ea quo, nulla cupiditate pariatur
							magnam, quas laudantium reiciendis molestias sint voluptate
							aperiam vel provident reprehenderit qui. Lorem ipsum dolor sit
							amet consectetur adipisicing elit. Repellat iusto earum similique
							consequuntur, rem provident inventore eligendi odit illum fuga
							nihil deserunt mollitia ex eaque tempore sed quos vero? Eaque?
						</p>

						<p>
							Lorem ipsum dolor sit amet consectetur adipisicing elit. Adipisci
							maiores consequuntur illo, repellat labore fugit odio quod minima
							iusto provident, suscipit cum, soluta incidunt inventore vel sit.
							Sequi, cumque molestias! Lorem ipsum dolor sit amet consectetur
							adipisicing elit. Voluptas pariatur, magni neque deserunt iusto
							magnam tempora accusantium, nulla asperiores ducimus libero
							recusandae autem atque ipsa hic numquam nesciunt earum sed.
						</p>
					</div>
				</div>
			</section>
		</div>
	);
}

export default TermsAndConditions;
