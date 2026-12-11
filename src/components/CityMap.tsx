/**
 * «Банки на карте в <городе>»: виджет Яндекс Карт без ключа, поиск «банк» вокруг центра города.
 * Город меняет скрипт страницы (public/js/site.js): [data-city="loc"], iframe[data-city-map], a[data-city-map-link].
 * Логотип и копирайт Яндекса не скрываются.
 */
export function CityMap({ cityName, cityIn, center }: { cityName: string; cityIn: string; center?: [number, number] }) {
  const ll = center ? center[0] + "%2C" + center[1] : null;
  return (
    <section className="sec wrap citymap" aria-label={"Банки на карте: " + cityName}>
      <h2>Банки на карте в <span data-city="loc" suppressHydrationWarning>{cityIn}</span></h2>
      <p className="citymap-note">Отделения и банкоматы по данным Яндекс Карт</p>
      <div className="citymap-box">
        {ll ? (
          <iframe
            data-city-map
            loading="lazy"
            title="Банки на карте"
            src={"https://yandex.ru/map-widget/v1/?ll=" + ll + "&z=12&text=%D0%B1%D0%B0%D0%BD%D0%BA"}
            width="100%"
            height="100%"
            frameBorder="0"
            allowFullScreen
            suppressHydrationWarning
          />
        ) : null}
      </div>
      {ll ? (
        <a className="citymap-link" data-city-map-link href={"https://yandex.ru/maps/?ll=" + ll + "&z=12&text=банк"} target="_blank" rel="noopener" suppressHydrationWarning>
          Открыть в Яндекс Картах
        </a>
      ) : null}
    </section>
  );
}
