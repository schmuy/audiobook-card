# Audiobook Card

Browse a Music Assistant audiobook library and start a book on a chosen player.

```yaml
type: custom:schmu-audiobook-card
entity_id: media_player.bed_2_homepod_mini
players:
  - entity: media_player.bed_2_homepod_mini
    name: Bed 2
  - entity: media_player.bed_3_homepod_mini
    name: Bed 3
series:
  - name: Sherlock Holmes
    match:
      - A Study in Scarlet
      - The Sign of the Four
      - Sherlock Holmes
```

| Option      | Required | Description                                                                      |
| ----------- | -------- | -------------------------------------------------------------------------------- |
| `entity_id` | yes      | Default player. It must be a Music Assistant player entity.                      |
| `players`   | no       | Players offered in the picker, as entity ids or `entity` + `name`.               |
| `page_size` | no       | Covers per page. Defaults to 8, or 6 when the card is narrower than about 600px. |
| `series`    | no       | Series that can't be worked out from the titles. See below.                      |

## Playing a book

Tap a book to open its details, pick a player, then:

- **Play** starts the book. Music Assistant decides where it starts. If the book is already on that player, the button pauses or resumes it.
- **Play again from the start** starts the book, then jumps to the beginning once it is playing.

The chosen player is remembered on each device. Author, length and progress only appear for a book that is loaded on one of the listed players, because Music Assistant doesn't provide them otherwise.

## Series

Music Assistant returns no series information for audiobooks, so the card reads it from titles such as `Narnia 2: ...`, `... | Lord of the Rings, Book 1` or several books starting `Harry Potter and the ...`. A series is shown once it has at least two different books.

Use `series` for the rest. `match` is a list of title fragments (case is ignored). A book joins the first series with a matching fragment, and the order of the fragments is the reading order.
