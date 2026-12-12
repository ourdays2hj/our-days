export const icons=["cat", "dog", "tiger", "squirrel", "rabbit", "hamster", "bear", "panda", "penguin", "chick", "duck", "fox", "frog", "cow", "catlove", "catkiss", "catlaugh", "catscream", "paws", "lips", "sparkheart", "growheart", "twohearts", "arrowheart", "giftheart", "broken", "redheart", "orangeheart", "yellowheart", "greenheart", "blueheart", "purpleheart", "blackheart", "whiteheart", "star", "moon", "cloud", "rainbow", "clover", "bow", "tulip", "sunflower", "strawberry", "cherry", "peach", "grapes", "cake", "pudding", "icecream", "creamsoda", "soda", "bubbletea", "popcorn", "gamepad", "headphones", "cd", "laptop", "computer", "disk", "camera", "letter", "mailbox", "film", "smile", "happy", "upside", "wink", "calm", "love", "hearts", "kiss", "kiss2", "silly", "tongue", "cool", "raised", "smirk", "sad", "frown", "angry", "starface", "plead", "tired", "cry", "steam", "shock", "scream", "fear", "sleepy", "sigh", "oops", "think", "quiet", "blank", "roll", "grimace", "sleep", "sweat", "hug"];

export function avatarNode(value){
  const s=document.createElement("span");
  if(icons.includes(value)){
    const im=document.createElement("img");
    im.src="./"+value+".png";
    im.alt=value;
    im.className="pixel-avatar";
    s.append(im);
  }else{
    s.textContent=value||"♡";
  }
  return s;
}

export function picker(select,host){
  for(const name of icons){
    const o=new Option(name,name);
    select.add(o);
  }
  const grid=document.createElement("div");
  grid.className="pixel-picker";
  for(const name of icons){
    const b=document.createElement("button");
    b.type="button";
    b.title=name;
    b.setAttribute("aria-label",name);
    b.append(avatarNode(name));
    b.onclick=()=>{
      select.value=name;
      select.dispatchEvent(new Event("change"));
    };
    grid.append(b);
  }
  function sync(){
    [...grid.children].forEach(b=>
      b.classList.toggle("chosen",b.title===select.value)
    );
  }
  select.addEventListener("change",sync);
  const preview=document.createElement("div");preview.className="avatar-preview";host.append(preview,grid);const update=()=>{preview.replaceChildren(avatarNode(select.value),document.createTextNode("Selected icon ♡"))};select.addEventListener("change",update);update();
  sync();
}
