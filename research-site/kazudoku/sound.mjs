const cues = {
    place: [[392, 0, 0.085], [523, 0.035, 0.105]],
    return: [[330, 0, 0.08]],
    solved: [[392, 0, 0.16], [494, 0.095, 0.18], [587, 0.19, 0.24]],
};

export function createSoundEffects(Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext) {
    let context;

    async function setEnabled(enabled) {
        if (!enabled) {
            const active = context;
            context = undefined;
            if (active) await active.close().catch(() => {});
            return false;
        }
        if (!Audio) return false;

        let next;
        try {
            next = new Audio();
            await next.resume();
            context = next;
            return true;
        } catch {
            if (next) await next.close().catch(() => {});
            return false;
        }
    }

    function play(cue) {
        if (!context || context.state !== "running") return;
        const now = context.currentTime;
        for (const [frequency, offset, duration] of cues[cue]) {
            const start = now + offset;
            const voice = context.createOscillator();
            const volume = context.createGain();
            voice.type = "sine";
            voice.frequency.setValueAtTime(frequency, start);
            volume.gain.setValueAtTime(0.001, start);
            volume.gain.exponentialRampToValueAtTime(0.09, start + 0.018);
            volume.gain.exponentialRampToValueAtTime(0.001, start + duration);
            voice.connect(volume);
            volume.connect(context.destination);
            voice.start(start);
            voice.stop(start + duration);
            voice.onended = () => {
                voice.disconnect();
                volume.disconnect();
            };
        }
    }

    return { available: Boolean(Audio), setEnabled, play };
}
