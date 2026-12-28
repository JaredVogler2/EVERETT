// Read the actual CSS leader tip and game rig in the same frame. Coordinates
// are CSS pixels so the numbers can also be checked against a touch target.
export function installDiners() {
  globalThis.diners = () => {
    const e = globalThis.everett, camera = e.stage.camera;
    const box = e.stage.renderer.domElement.getBoundingClientRect();
    const spot = point => {
      const p = point.clone().project(camera);
      return [box.left + (1 + p.x) * box.width / 2, box.top + (1 - p.y) * box.height / 2];
    };
    const seats = e.handles.pins.filter(x => x.act.on?.startsWith('p:')).map(pin => {
      const pid = Number(pin.act.on.slice(2)), actor = e.actors.cast.get(pid);
      const chest = e.actors.point(pid, 'chest'), eye = e.actors.point(pid, 'eyes');
      if (!actor || !chest || !eye) return null;
      const style = getComputedStyle(pin.lead), label = pin.el.getBoundingClientRect();
      const t = new DOMMatrix(style.transform === 'none' ? undefined : style.transform);
      const w = parseFloat(style.width);
      const tip = style.display === 'none' ? null : [label.left + t.e + t.a * w, label.top + t.f + t.b * w];
      const scale = box.height / (2 * Math.tan(camera.fov * Math.PI / 360) * chest.distanceTo(camera.position));
      return { name: pin.act.say, mode: pin.mode, from: [label.left + t.e, label.top + t.f],
        tip, chest: spot(chest), eyes: spot(eye),
        aim: [pin.vx, pin.vy], scale, stance: actor.stance };
    }).filter(Boolean);
    for (const seat of seats) {
      if (!seat.tip) continue;
      const distance = s => Math.hypot(s.chest[0] - seat.tip[0], s.chest[1] - seat.tip[1]);
      seat.nearest = [...seats].sort((a, b) => distance(a) - distance(b))[0].name;
      seat.miss = distance(seat) / seat.scale;
    }
    return seats;
  };
}
