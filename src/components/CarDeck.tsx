import { asset } from "@/lib/paths";

/* Автокредиты: «шоурум» из четырёх автомобилей без брендов. Механика .stage/.bcard и JS общие с каруселью карт. */
const CARS = ["crossover", "sedan", "suv", "hatch"];

export function CarDeck() {
  return (
    <div className="deck deck-cars" aria-hidden="true" data-hero>
      <div className="stage" id="stage" data-deck="cars">
        {CARS.map((c) => (
          <div className="bcard car-slide" key={c}>
            <img src={asset(`img/car-${c}.webp`)} alt="" loading="eager" decoding="async" draggable={false} />
          </div>
        ))}
      </div>
    </div>
  );
}
