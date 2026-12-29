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
| `title`     | no       | Heading above the library on narrow cards. Without it: Audiobooks.                 |
| `players`   | no       | Players offered in the picker, as entity ids or `entity` + `name` + `sleep_timer`. |
| `series`    | no       | Series that can't be worked out from the titles. See below.                        |

## Layout

The card adapts to its own size, so the same card works on a wall tablet and a phone:

- **900px and wider:** the library on the left, the player on the right. In a sections dashboard, turn on **Full width** in the card's **Layout** tab.
- **Narrower:** one at a time. The bar at the bottom of the library opens the player. If an audiobook is already playing on one of the players, the card starts on the player instead.

A wider card shows more columns of books, and a taller one more rows. Scroll for the rest. When the dashboard doesn't set a height, the card shows a little over two rows. The colours are the card's own, with a dark and a light version that follow Home Assistant's theme.

The button beside the search box switches the library between covers and a list. The choice is remembered on each device.

## Playing a book

Tap a book to open its details, pick a player, then:

- **Play** starts the book. Music Assistant decides where it starts. If the book is already on that player, the button pauses or resumes it.
- **Play again from the start** starts the book, then jumps to the beginning once it is playing.
- **A chapter** starts the book, then jumps to that chapter once it is playing. This needs the integration under [Chapters, authors and favourites](#chapters-authors-and-favourites).

In each case the card then shows **Now playing**: chapters, progress, back and forward 30 seconds, volume and the sleep timer. For a book with chapters, the outlined bar under the title shows how far you are in the whole book, and the large one is the current chapter. Drag the large one to move within the chapter, and use the chapter list to go further. Without chapters, the large one is the whole book.

The player picker shows whether each player is playing or paused, whatever it is playing. The chosen player is remembered on each device. A book's details show its progress only while it is loaded on the chosen player.

## Chapters, authors and favourites

Home Assistant's Music Assistant integration has no chapters, authors or favourite action for audiobooks. The card gets them through the [Music Assistant Queue Actions](https://github.com/droans/mass_queue) integration (`mass_queue`), which passes requests on to Music Assistant. Once it is installed there is nothing to configure, and no Audiobookshelf key is needed.

It adds:

- the chapter list, for Audiobookshelf books and for files with chapters inside (such as `.m4b`)
- the author and length on every book's details
- the **Authors** tab, and authors under the covers
- **Continue listening**, and a progress bar on books that are part-way through
- a star on the details page to add or remove a favourite

Without it, the card shows the progress bar and 30-second buttons only, favourites are read-only, there is no **Authors** tab or **Continue listening**, and author and length appear only for a book that is loaded on a player.

## Short stories

Podcasts in Music Assistant get a **Stories** tab, meant for short stories kept together by season. It needs the same integration, and is hidden when there are no podcasts.

- Seasons named like `#01: The Adventure Begins` come first, in number order. The rest follow by name.
- Open a season to see its stories, which are finished, and how much is left of one that is part-way through. Stories follow their episode numbers, or their names when those are missing.
- Tap a story to play it and the rest of the season after it. **Continue** starts at the first story that isn't finished.
- In **Now playing**, previous and next move between stories.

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
