import {useLayoutEffect,useRef,useState,type RefObject} from 'react'
import {downloadShelfCard} from '../stars/shelfCard'

export const ShelfCardPreview=({image,description,opener,onClose}:{image:Blob;description:string;opener:RefObject<HTMLButtonElement|null>;onClose:()=>void})=>{
  const dialog=useRef<HTMLDialogElement>(null),picture=useRef<HTMLImageElement>(null),done=useRef<HTMLButtonElement>(null)
  const [saved,setSaved]=useState(false)
  useLayoutEffect(()=>{
    const modal=dialog.current!,url=URL.createObjectURL(image),returnTo=opener.current
    picture.current!.src=url
    modal.showModal();done.current?.focus()
    return()=>{modal.close();URL.revokeObjectURL(url);if(returnTo?.isConnected)returnTo.focus({preventScroll:true})}
  },[image,opener])
  return <dialog ref={dialog} className="zp-shelf-card-preview" data-shelf-card-preview aria-labelledby="shelf-card-preview-title" aria-describedby="shelf-card-preview-note" onCancel={event=>{event.preventDefault();onClose()}}>
    <header><div><span>Made yours</span><h2 id="shelf-card-preview-title">Your collection card</h2></div><button ref={done} type="button" data-close-shelf-card onClick={onClose}>Done</button></header>
    <div className="zp-shelf-card-art"><img ref={picture} alt={description}/></div>
    <footer><p id="shelf-card-preview-note">Includes your profile name. Share it if you choose.</p><button type="button" data-save-shelf-card onClick={()=>{downloadShelfCard(image);setSaved(true)}}>Save image</button></footer>
    <p className="zp-shelf-card-save-status" role="status">{saved?'Image saved locally.':''}</p>
  </dialog>
}
