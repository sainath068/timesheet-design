import React from 'react';
import { Dialog } from 'primereact/dialog'
import { Button } from 'primereact/button'
const ConfirmDialog = ({ visible, onHide, onConfirm, title, message, details }) => {
  return (
    <div>

    <Dialog
      header={title || 'Confirm Action'}
      visible={visible}
      style={{ width: '50vw' }}
      footer={
        <div>
          <Button label="Cancel" icon="pi pi-times" onClick={onHide} className="p-button-text" />
          <Button label="Confirm" icon="pi pi-check" onClick={onConfirm} autoFocus />
        </div>
      }
      onHide={onHide}
    >
      <div>
        <p>{message}</p>
        {details && (
          <div style={{ marginTop: '1rem', fontWeight: 'bold' }}>
            <pre>{JSON.stringify(details, null, 2)}</pre>
          </div>
        )}
      </div>
    </Dialog>

    </div>
  )
}

export default ConfirmDialog