# Workout Interval Timer

A simple, customizable, and responsive web-based interval timer for your workouts. Designed to work great on both desktop and mobile devices.

**Live Demo:** [https://quickworkouttimer.netlify.app/](https://quickworkouttimer.netlify.app/)

## Features

*   **Customizable Intervals:** Add, remove, and reorder intervals (drag & drop).
*   **Adjustable Settings:** Set custom names, colors, and durations for each interval.
*   **Rounds:** Configure the number of rounds for your workout.
*   **Sound Effects:**
    *   Beeps 3 seconds before the end of an interval.
    *   Distinct sound for the end of an interval.
    *   Multiple sound types: Soft, Loud, Sharp, Game, Arcade, Bell, Laser.
    *   High volume optimized for use with background music.
*   **Responsive Design:** Optimized interface for both desktop and mobile screens.
*   **Auto-Save:** Your settings (intervals, sounds, rounds) are automatically saved to your browser's local storage.

## How to Use

1.  **Setup:**
    *   Use the **+ Add Interval** button to create new workout phases.
    *   Click the **≡** icon to drag and reorder intervals.
    *   Click the color circle to change the background color for that interval.
    *   Adjust the time using the **-** and **+** buttons.
    *   Set the total number of **Rounds**.
    *   Enable sound and choose your preferred beep style.
2.  **Start:** Click the **Start** button to begin your workout.
3.  **Workout:**
    *   The screen will change color based on the current interval.
    *   Use **Pause/Resume** to control the timer.
    *   Use **Restart** to go back to the beginning.

## Running Locally

To run this project on your local machine, simply clone the repository and open `index.html` in your web browser.

```bash
git clone https://github.com/yourusername/workouttimer.git
cd workouttimer
# Open index.html in your browser
```

## Technologies Used

*   HTML5
*   CSS3 (Responsive Flexbox Layout)
*   JavaScript (ES6+, Web Audio API)

## License

This project is open source and available under the [MIT License](LICENSE).
