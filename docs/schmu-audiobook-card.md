# Audiobook Card

Browse a Music Assistant audiobook library and start a book on a chosen player.

```yaml
type: custom:schmu-audiobook-card
entity_id: media_player.bed_2_homepod_mini
players:
  - entity: media_player.bed_2_homepod_mini
    name: Bed 2
    sleep_timer: timer.bed_2_sleep
  - entity: media_player.bed_3_homepod_mini
    name: Bed 3
    sleep_timer: timer.bed_3_sleep
series:
  - name: Sherlock Holmes
    match:
      - A Study in Scarlet
      - The Sign of the Four
      - Sherlock Holmes
```

Every option can also be set in the card's visual editor.

| Option      | Required | Description                                                                        |
| ----------- | -------- | ---------------------------------------------------------------------------------- |
| `entity_id` | yes      | Default player. It must be a Music Assistant player entity.                        |
| `players`   | no       | Players offered in the picker, as entity ids or `entity` + `name` + `sleep_timer`. |
| `series`    | no       | Series that can't be worked out from the titles. See below.                        |

## Layout

The card adapts to its own size, so the same card works on a wall tablet and a phone:

- **900px and wider:** the library on the left, the player on the right. In a sections dashboard, turn on **Full width** in the card's **Layout** tab.
- **Narrower:** one at a time. The bar at the bottom of the library opens the player.

A wider card shows more columns of books, and a taller one more rows. When the dashboard doesn't set a height, the card shows two rows. The colours are the card's own, with a dark and a light version that follow Home Assistant's theme.

## Playing a book

Tap a book to open its details, pick a player, then:

- **Play** starts the book. Music Assistant decides where it starts. If the book is already on that player, the button pauses or resumes it.
- **Play again from the start** starts the book, then jumps to the beginning once it is playing.

Either way the card then shows **Now playing**: chapters, progress, back and forward 30 seconds, volume and the sleep timer. Drag the progress bar to move through the book.

The chosen player is remembered on each device. A book's details show its progress only while it is loaded on the chosen player.

## Chapters, authors and favourites

Home Assistant's Music Assistant integration has no chapters, authors or favourite action for audiobooks. The card gets them through the [Music Assistant Queue Actions](https://github.com/droans/mass_queue) integration (`mass_queue`), which passes requests on to Music Assistant. Once it is installed there is nothing to configure, and no Audiobookshelf key is needed.

It adds:

- the chapter list, for Audiobookshelf books and for files with chapters inside (such as `.m4b`)
- the author and length on every book's details
- the **Authors** tab, and authors under the covers
- **Continue listening**, and a progress bar on books that are part-way through
- a heart on the details page to add or remove a favourite

Without it, the card shows the progress bar and 30-second buttons only, favourites are read-only, there is no **Authors** tab or **Continue listening**, and author and length appear only for a book that is loaded on a player.

## Sleep timer

The timer runs in Home Assistant, so it still works when the phone locks or the page closes.

1. Create a timer helper for each player under **Settings → Devices & services → Helpers**, and set it as that player's `sleep_timer`.
2. Create one automation. Each trigger's `id` is the player to pause:

   ```yaml
   alias: Audiobook sleep timer
   mode: parallel
   triggers:
     - trigger: timer.finished
       target:
         entity_id: timer.bed_2_sleep
       id: media_player.bed_2_homepod_mini
     - trigger: timer.finished
       target:
         entity_id: timer.bed_3_sleep
       id: media_player.bed_3_homepod_mini
   actions:
     - action: media_player.media_pause
       target:
         entity_id: "{{ trigger.id }}"
   ```

Turn on **Restore** for each timer to keep it running through a Home Assistant restart.

## Series

Music Assistant returns no series information for audiobooks, so the card reads it from titles such as `Narnia 2: ...`, `... | Lord of the Rings, Book 1` or several books starting `Harry Potter and the ...`. A series is shown once it has at least two different books.

Use `series` for the rest. `match` is a list of title fragments (case is ignored). A book joins the first series with a matching fragment, and the order of the fragments is the reading order.

## When something is offline

If Music Assistant can't be reached, the card says so, offers **Try again**, and retries by itself every 30 seconds.
