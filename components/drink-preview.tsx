// Everyday photographs are generated serving concepts; Midnight is Stoked's original photo.
// Drinks added in the admin without a photo show the Stoked logo instead.
export function DrinkPreview({ id, name }: { id: string | null; name: string }) {
  if (!id) return <figure className="drink-visual drink-photo drink-logo-only">
    <img src="/images/brand/orange-logo.webp" width={1000} height={460} alt={name + " at Stoked Coffee"} />
  </figure>;
  const original = id === "midnight";
  return <figure className="drink-visual drink-photo">
    <img
      src={original ? "/images/midnight-campfire.png" : `/images/drinks/${id === "americano" ? "americano-iced" : id}.webp`}
      width={original ? 571 : 1000}
      height={original ? 710 : 1000}
      alt={original ? "Stoked Midnight Campfire Latte with its toasted topping" : `${name} — realistic serving concept`}
    />
    {original && <figcaption>STOKED ORIGINAL</figcaption>}
  </figure>;
}
